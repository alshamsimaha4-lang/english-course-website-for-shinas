/** Server parts that the offline copy does not have. */
const none = () => { throw new Error("Not in the offline copy."); };
export { none as userClient, none as adminClient, none as logout };
