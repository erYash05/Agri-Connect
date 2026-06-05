const BaseCommand = require("./BaseCommand");
const Dispute = require("../models/Dispute");
const Order = require("../models/Order");

class ResolveDisputeCommand extends BaseCommand {
  async execute() {
    const dispute = await Dispute.findByIdAndUpdate(
      this.context.disputeId,
      { status: "resolved", resolution: this.context.resolution },
      { new: true }
    );
    if (dispute?.order) await Order.findByIdAndUpdate(dispute.order, { status: "verified" });
    return dispute;
  }
}

module.exports = ResolveDisputeCommand;
