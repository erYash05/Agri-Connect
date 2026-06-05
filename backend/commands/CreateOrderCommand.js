const BaseCommand = require("./BaseCommand");
const marketplaceService = require("../services/marketplaceService");

class CreateOrderCommand extends BaseCommand {
  execute() {
    return marketplaceService.acceptBid(this.context.bidId);
  }
}

module.exports = CreateOrderCommand;
