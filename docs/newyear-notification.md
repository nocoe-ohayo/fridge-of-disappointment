# Annual New Year greeting (unreleased candidate)

Users can explicitly opt in through Settings. At the device's Gregorian
New Year boundary (Jan 1, 00:00), show a greeting with emoji and the selected
language's standard-language blessing. No account, cloud notification service
or personal information is used. The setting defaults off. 21 standard-language
messages are included; other display modes fall back to a corresponding
standard language or English. This is app copy, not a recipe translation pack.

- **iOS:** local repeating calendar notification; requires system authorization.
  Focus, device power and OS delivery rules may affect timing.
- **Android:** local alarm and notification; requires notification permission,
  and exact scheduling uses the separate system-granted exact-alarm access where
  relevant. Otherwise the system may deliver later on Jan 1. Rescheduled after
  reboot, package upgrade, time zone changes, or exact-alarm permission grant.
  No notification sent if opted out or not permitted.
- **Windows portable:** native notification while the application process is
  running. Windows system notification settings may suppress it. Cannot promise
  notification when the app is completely closed. No startup task is created.
- **Web/HarmonyOS candidate:** foreground greeting only while visible, not
  reliable when closed. HarmonyOS native notification scheduling is separate
  future work after compilation and device validation.

The existing v1.4.1 QA/release is not modified. Native SDK/device and Windows
runtime validation are still pending for this candidate.
