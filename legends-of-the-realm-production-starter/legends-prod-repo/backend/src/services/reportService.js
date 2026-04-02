const queries = require("../db/queries");
function createReport(reporter, target, reason) {
  queries.insertReport.run(reporter.characterId, target.characterId, reason, new Date().toISOString());
}
module.exports = { createReport };
