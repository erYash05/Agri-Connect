class BaseCommand {
  constructor(context = {}) {
    this.context = context;
  }

  async execute() {
    throw new Error("Command must implement execute()");
  }
}

module.exports = BaseCommand;
