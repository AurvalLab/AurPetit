"""Task adapter for the shared Star Code visit workflow."""
from maa.custom_action import CustomAction

from client_config import parse_custom_param
from daily.runtime import Runtime
from registration import agent_action
from star_visit import visit_by_star_code


@agent_action("maapetit.star_visit")
class StarVisit(CustomAction):
    def run(self, context, argv):
        params = parse_custom_param(argv.custom_action_param)
        return visit_by_star_code(Runtime(context, allow_background=False), params.get("star_code", ""))
