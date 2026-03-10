export function createLeadsService(repository) {
  return {
    verifyLeadEmail(email) {
      repository.upsertVerifiedEmail(email);
    },
    getVerifiedEmailStrings() {
      return repository.listVerifiedEmails();
    },
    getVerifiedLeadRecords() {
      return repository.listVerifiedEmailRecords();
    }
  };
}
