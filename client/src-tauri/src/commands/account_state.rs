//! UID-scoped journals shared with Python AccountState.
use super::utils::{get_app_data_dir, get_exe_directory, write_atomic};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};

pub(super) fn valid_account_key(key: &str) -> bool {
    key.strip_prefix("CN:").is_some_and(|uid| {
        !uid.is_empty() && uid.len() <= 32 && uid.bytes().all(|c| c.is_ascii_digit())
    })
}

fn account_path(key: &str) -> Result<PathBuf, String> {
    if !valid_account_key(key) {
        return Err("账号 UID 无效。".into());
    }
    Ok(get_app_data_dir()?
        .join("config/accounts/CN")
        .join(format!("{}.json", &key[3..])))
}

pub(super) fn read_json(path: &Path) -> Result<Option<Value>, String> {
    if !path.is_file() {
        return Ok(None);
    }
    if std::fs::metadata(path).map_err(|e| e.to_string())?.len() > 64 * 1024 * 1024 {
        return Err("账号状态文件超过 64 MiB。".into());
    }
    let text = std::fs::read_to_string(path).map_err(|e| e.to_string())?;
    serde_json::from_str(text.trim_start_matches('\u{feff}'))
        .map(Some)
        .map_err(|_| format!("账号 JSON 格式无效：{}", path.display()))
}

pub(super) fn read_role(key: &str) -> Result<Value, String> {
    let path = account_path(key)?;
    let value = read_json(&path)?.unwrap_or_else(|| {
        json!({
            "schema_version": 3, "scope": "game_account", "region": "CN", "uid": &key[3..],
            "tasks": {}, "blessing": {}, "observations": {},
        })
    });
    if value["schema_version"] != 3
        || value["uid"] != key[3..]
        || value["region"] != "CN"
        || !value["tasks"].is_object()
        || !value["blessing"].is_object()
        || !value["observations"].is_object()
        || value.get("migration").is_some_and(|v| !v.is_object())
    {
        return Err("UID 账号存档格式无效。".into());
    }
    Ok(value)
}

pub(super) fn update_role(
    key: &str,
    change: impl FnOnce(&mut Value) -> Result<(), String>,
) -> Result<(), String> {
    let directory = get_app_data_dir()?.join("config/accounts");
    std::fs::create_dir_all(&directory).map_err(|_| "无法创建账号数据目录。")?;
    // Same OS lock file as Python; it covers Python's first-byte lock too.
    let lock = std::fs::OpenOptions::new()
        .create(true)
        .truncate(false)
        .read(true)
        .write(true)
        .open(directory.join("store.lock"))
        .map_err(|_| "无法打开账号数据锁。")?;
    lock.lock().map_err(|_| "无法锁定账号数据。")?;
    let mut journal = read_role(key)?;
    change(&mut journal)?;
    journal["updated_at"] = json!(chrono::Utc::now().to_rfc3339());
    let raw = serde_json::to_vec_pretty(&journal).map_err(|_| "账号数据编码失败。")?;
    if raw.len() > 64 * 1024 * 1024 {
        return Err("账号状态 JSON 超过 64 MiB。".into());
    }
    let path = account_path(key)?;
    write_atomic(&path, &raw).map_err(|_| "无法保存账号数据。")?;
    Ok(())
}

pub(super) fn account_keys() -> Result<Vec<String>, String> {
    let directory = get_app_data_dir()?.join("config/accounts/CN");
    let mut keys = Vec::new();
    if !directory.exists() {
        return Ok(keys);
    }
    for entry in std::fs::read_dir(directory).map_err(|_| "无法读取账号目录。")? {
        let path = entry.map_err(|_| "无法读取账号文件。")?.path();
        if path.extension().and_then(|v| v.to_str()) != Some("json") {
            continue;
        }
        if let Some(uid) = path.file_stem().and_then(|v| v.to_str()) {
            let key = format!("CN:{uid}");
            if valid_account_key(&key) {
                keys.push(key);
            }
        }
    }
    keys.sort();
    Ok(keys)
}

fn read_account_state() -> Result<Value, String> {
    let root = get_app_data_dir()?;
    let index = read_json(&root.join("config/accounts/index.json"))?.unwrap_or(json!({}));
    let key = index["active_game_account"]
        .as_str()
        .filter(|key| valid_account_key(key));
    if let Some(key) = key {
        if !account_path(key)?.is_file() {
            return Err("当前 UID 的账号存档缺失，请恢复对应 JSON。".into());
        }
    }
    let account = key.map(read_role).transpose()?;
    let legacy = if account.is_none() {
        read_json(&root.join("config/account_state.json"))?
    } else {
        None
    };
    let source = account.as_ref().or(legacy.as_ref());
    let tasks = source.map(|v| v["tasks"].clone()).unwrap_or(json!({}));
    let observations = source
        .and_then(|v| v.get("observations"))
        .cloned()
        .unwrap_or(json!({}));
    let blessing = match source.and_then(|v| v.get("blessing")) {
        Some(value) => value.clone(),
        None => json!({
            "inventory": read_json(&root.join("config/blessing/inventory.json"))?,
            "last_scan": read_json(&root.join("config/blessing/last_scan.json"))?,
        }),
    };
    let latest = ["inventory", "last_scan"]
        .iter()
        .filter_map(|name| blessing.get(name).filter(|v| v.is_object()))
        .max_by_key(|v| v["record"]["updated_at"].as_str().unwrap_or(""));
    let summary = latest.map(|value| {
        let mut record = value.clone();
        if let Some(object) = record.as_object_mut() {
            for key in ["organization", "excluded_items", "unresolved", "items"] {
                object.remove(key);
            }
        }
        record
    });
    let resources = get_exe_directory()?.join("resource/data");
    let mut wardrobe = source
        .and_then(|v| v.get("wardrobe"))
        .cloned()
        .unwrap_or(json!({}));
    for name in ["inventory", "last_scan"] {
        if let Some(parts) = wardrobe
            .get_mut(name)
            .and_then(|v| v.get_mut("parts"))
            .and_then(Value::as_object_mut)
        {
            for part in parts.values_mut() {
                if let Some(object) = part.as_object_mut() {
                    object.remove("items");
                }
            }
        }
    }
    Ok(json!({
        "account_key": key, "uid": account.as_ref().and_then(|v| v["uid"].as_str()),
        "tasks": tasks, "observations": observations, "blessing": summary, "wardrobe": wardrobe,
        "catalog": read_json(&resources.join("blessing_catalog.json"))?,
        "rotation": read_json(&resources.join("xinghai_rotation.json"))?,
    }))
}

#[tauri::command]
pub async fn get_account_state() -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(read_account_state)
        .await
        .map_err(|error| error.to_string())?
}

pub(crate) fn multi_account_stats_enabled_in(root: &Path) -> bool {
    for filename in ["mxu-AurPetit.json", "mxu-MaaPetit.json"] {
        let cfg_path = root.join("config").join(filename);
        if let Ok(Some(doc)) = read_json(&cfg_path) {
            if let Some(enabled) = doc
                .get("settings")
                .and_then(|s| s.get("multiAccountStats"))
                .and_then(Value::as_bool)
            {
                return enabled;
            }
            return true;
        }
    }
    true
}

fn remove_file_if_exists(path: &Path) -> Result<(), String> {
    match std::fs::remove_file(path) {
        Ok(()) => Ok(()),
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(err) => Err(format!("无法删除统计文件 {}: {err}", path.display())),
    }
}

/// 删除指定 `CN:<uid>` 的钓鱼统计账本，并重置 `account_state.json` 中匹配的当前 UID 记录。
/// 保留非统计资产（如兑换码记录、衣柜/祈愿存档），避免误删无关数据。
pub fn delete_stats_account_in(root: &Path, account_key: &str) -> Result<Value, String> {
    let trimmed = account_key.trim();
    if !valid_account_key(trimmed) {
        return Err("无效的账号 UID，仅支持移除指定 UID 记录。".into());
    }
    let uid = &trimmed[3..];

    let fishing_dir = root.join("config/fishing_stats");
    if fishing_dir.is_dir() {
        let lock = std::fs::OpenOptions::new()
            .create(true)
            .truncate(false)
            .read(true)
            .write(true)
            .open(fishing_dir.join("store.lock"))
            .map_err(|_| "无法打开钓鱼统计锁文件。")?;
        lock.lock().map_err(|_| "无法锁定钓鱼统计文件。")?;
        remove_file_if_exists(&fishing_dir.join("CN").join(format!("{uid}.json")))?;
    }

    let state_path = root.join("config/account_state.json");
    if state_path.is_file() {
        let lock = std::fs::OpenOptions::new()
            .create(true)
            .truncate(false)
            .read(true)
            .write(true)
            .open(root.join("config/account_state.lock"))
            .map_err(|_| "无法打开账号状态锁文件。")?;
        lock.lock().map_err(|_| "无法锁定账号状态文件。")?;
        if let Some(mut state) = read_json(&state_path)? {
            let mut changed = false;
            if let Some(obj) = state.as_object_mut() {
                if obj
                    .get("current_uid")
                    .and_then(Value::as_str)
                    .map(str::trim)
                    .is_some_and(|cur| cur == trimmed || cur == uid)
                {
                    obj.insert("current_uid".to_string(), Value::Null);
                    changed = true;
                }
                if let Some(accounts) = obj.get_mut("accounts").and_then(Value::as_object_mut) {
                    for candidate in [trimmed, uid] {
                        let should_remove = if let Some(bucket) =
                            accounts.get_mut(candidate).and_then(Value::as_object_mut)
                        {
                            if bucket.remove("fishing_footprints_scheduled_claim").is_some() {
                                changed = true;
                            }
                            bucket.keys().all(|k| k == "last_seen_at")
                        } else {
                            false
                        };
                        if should_remove && accounts.remove(candidate).is_some() {
                            changed = true;
                        }
                    }
                }
            }
            if changed {
                let bytes =
                    serde_json::to_vec_pretty(&state).map_err(|_| "账号状态编码失败。")?;
                write_atomic(&state_path, &bytes).map_err(|_| "无法更新账号状态文件。")?;
            }
        }
    }

    let fishing = super::fishing_stats::build_fishing_stats_response_in_root(root, None)?;
    Ok(json!({
        "fishing": fishing,
    }))
}

/// 移除指定 UID 的统计记录并通知前端刷新。
#[tauri::command]
pub async fn delete_stats_account(
    app: tauri::AppHandle,
    account_key: String,
) -> Result<Value, String> {
    use tauri::Emitter;
    let result = tauri::async_runtime::spawn_blocking(move || {
        let root = get_app_data_dir()?;
        delete_stats_account_in(&root, &account_key)
    })
    .await
    .map_err(|error| error.to_string())??;
    let _ = app.emit("fishing-stats-changed", ());
    Ok(result)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn make_temp_root(tag: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!(
            "aurpetit_account_state_{tag}_{}_{nanos}",
            std::process::id()
        ));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn multi_account_stats_enabled_defaults_true_and_honors_false() {
        let root = make_temp_root("toggle");
        assert!(multi_account_stats_enabled_in(&root));

        let cfg_dir = root.join("config");
        std::fs::create_dir_all(&cfg_dir).unwrap();
        let cfg_path = cfg_dir.join("mxu-AurPetit.json");

        std::fs::write(&cfg_path, r#"{"settings":{}}"#).unwrap();
        assert!(multi_account_stats_enabled_in(&root));

        std::fs::write(&cfg_path, r#"{"settings":{"multiAccountStats":true}}"#).unwrap();
        assert!(multi_account_stats_enabled_in(&root));

        std::fs::write(&cfg_path, r#"{"settings":{"multiAccountStats":false}}"#).unwrap();
        assert!(!multi_account_stats_enabled_in(&root));

        let _ = std::fs::remove_dir_all(&root);
    }

    #[test]
    fn delete_stats_account_removes_ledgers_resets_current_uid_and_keeps_unrelated_state() {
        let root = make_temp_root("delete_uid");
        let fish_cn = root.join("config/fishing_stats/CN");
        std::fs::create_dir_all(&fish_cn).unwrap();

        std::fs::write(fish_cn.join("102337.json"), r#"{"schema_version":1,"days":{}}"#).unwrap();
        std::fs::write(
            fish_cn.join("102337275.json"),
            r#"{"schema_version":1,"days":{}}"#,
        )
        .unwrap();

        let state_path = root.join("config/account_state.json");
        std::fs::write(
            &state_path,
            serde_json::to_vec_pretty(&json!({
                "current_uid": "CN:102337",
                "accounts": {
                    "CN:102337": {
                        "last_seen_at": "2026-12-16T08:00:00+08:00",
                        "fishing_footprints_scheduled_claim": {"2026-12-16": true}
                    },
                    "CN:102337275": {
                        "last_seen_at": "2026-12-16T09:00:00+08:00",
                        "redeemed_codes": ["CODE_A"],
                        "fishing_footprints_scheduled_claim": {"2026-12-16": true}
                    }
                }
            }))
            .unwrap(),
        )
        .unwrap();

        assert!(delete_stats_account_in(&root, "default").is_err());
        assert!(delete_stats_account_in(&root, "CN:../etc").is_err());
        assert!(delete_stats_account_in(&root, "").is_err());

        let res = delete_stats_account_in(&root, "CN:102337").unwrap();
        assert!(!fish_cn.join("102337.json").exists());
        assert!(fish_cn.join("102337275.json").is_file());
        assert_eq!(res["fishing"]["selected_key"], "CN:102337275");

        let state = read_json(&state_path).unwrap().unwrap();
        assert!(state["current_uid"].is_null());
        assert!(state["accounts"].get("CN:102337").is_none());
        assert_eq!(state["accounts"]["CN:102337275"]["redeemed_codes"][0], "CODE_A");

        let res2 = delete_stats_account_in(&root, "CN:102337275").unwrap();
        assert!(!fish_cn.join("102337275.json").exists());
        assert_eq!(res2["fishing"]["selected_key"], "default");

        let state2 = read_json(&state_path).unwrap().unwrap();
        assert_eq!(state2["accounts"]["CN:102337275"]["redeemed_codes"][0], "CODE_A");
        assert!(state2["accounts"]["CN:102337275"]
            .get("fishing_footprints_scheduled_claim")
            .is_none());

        let _ = std::fs::remove_dir_all(&root);
    }
}
