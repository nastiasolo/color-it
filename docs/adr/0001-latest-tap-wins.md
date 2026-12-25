# The latest tap wins when devices disagree

People can set and clear Marks offline, so two devices may hold different Marks for the same day. We keep the change made last according to the time of the tap on the device, not the time it reached the server, because an old offline change that syncs late should not overwrite a newer decision. We chose this over asking the person to resolve the conflict, since a wrong Mark takes one tap to fix.

## Consequences

- Clearing a Mark must be recorded with its own time, otherwise an older offline Mark would bring it back.
- A device with a wrong clock can win when it should not. The server caps the time at its own, so a clock that runs ahead cannot block later changes for good. We accept the rest for a personal tracker.
