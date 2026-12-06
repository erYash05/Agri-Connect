const BaseCommand = require("./BaseCommand");
const marketplaceService = require("../services/marketplaceService");

class AssignLogisticsCommand extends BaseCommand {
  execute() {
    return marketplaceService.assignLogistics(this.context.orderId, this.context.payload, this.context.user);
  }
}

module.exports = AssignLogisticsCommand;
