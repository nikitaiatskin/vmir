// Hanger only schedules local notifications (cool-off reminders), so it does not need the
// Push Notifications capability that expo-notifications adds by default. Removing it lets the
// app be signed with a free Apple ID (Personal Team), which does not support push.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = function withLocalNotificationsOnly(config) {
  return withEntitlementsPlist(config, (cfg) => {
    delete cfg.modResults['aps-environment'];
    return cfg;
  });
};
