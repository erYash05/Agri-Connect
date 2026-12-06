const BaseCommand = require("./BaseCommand");
const marketplaceService = require("../services/marketplaceService");

class AcceptBidCommand extends BaseCommand {
  execute() {
    return marketplaceService.acceptBid(this.context.bidId, this.context.user);
  }
}

module.exports = AcceptBidCommand;
