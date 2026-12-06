const BaseCommand = require("./BaseCommand");
const marketplaceService = require("../services/marketplaceService");

class ReleaseEscrowCommand extends BaseCommand {
  execute() {
    return marketplaceService.releaseEscrow(this.context.orderId, this.context.user);
  }
}

module.exports = ReleaseEscrowCommand;
