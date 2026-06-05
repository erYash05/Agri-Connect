class BaseRepository {
  constructor(model) {
    this.model = model;
  }

  create(payload) {
    return this.model.create(payload);
  }

  findById(id, populate = "") {
    return this.model.findById(id).populate(populate);
  }

  find(filter = {}, options = {}) {
    return this.model
      .find(filter)
      .sort(options.sort || { createdAt: -1 })
      .limit(options.limit || 50)
      .skip(options.skip || 0)
      .populate(options.populate || "");
  }

  updateById(id, payload) {
    return this.model.findByIdAndUpdate(id, payload, { new: true, runValidators: true });
  }
}

module.exports = BaseRepository;
