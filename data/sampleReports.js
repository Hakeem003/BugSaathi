// Legacy 4 demo reports preserved so existing report IDs/URLs (BS-1001..BS-1004) never break
export const legacySampleReports = [
  {
    id: "BS-1001",
    isSample: true,
    createdAt: "2026-12-27T11:20:00.000Z",
    gameName: "Striker Protocol",
    platform: "PC (Windows)",
    buildVersion: "v1.4.2",
    source: "Demo Dataset",
    category: "Crash & Exit",
    status: "Open",
    aiAnalyzed: true,
    originalFeedback:
      "Bhai ranked match ke baad jab disconnect hoke wapas squad lobby join karta hoon na, game seedha desktop pe crash ho jaata hai. Do baar ho chuka hai aaj, RP bhi cut gaya!",
    detectedLanguage: "Hinglish",
    title: "Client crashes to desktop when rejoining a ranked squad lobby after disconnect",
    description:
      "The player reports a reproducible desktop crash occurring when attempting to rejoin a ranked squad lobby immediately after experiencing a disconnect during or after a match. The crash has occurred twice in the same session and resulted in a ranked points (RP) penalty. This report was translated from Hinglish feedback.",
    stepsToReproduce: [
      { step: "Launch the game and queue into a ranked squad match.", isSuggested: true },
      { step: "Complete a ranked match and experience a network or session disconnect.", isSuggested: false },
      { step: "Attempt to rejoin the squad lobby after reconnecting.", isSuggested: false },
      { step: "Observe the client closing unexpectedly to the desktop without an in-game error prompt.", isSuggested: false }
    ],
    expectedBehaviour:
      "After reconnecting from a disconnect, the player should cleanly return to the squad lobby with accurate party state and no unintended RP penalty.",
    actualBehaviour:
      "The game client crashes directly to the desktop when rejoining the squad lobby after disconnecting, and ranked points (RP) are deducted.",
    severity: "Critical",
    severityReasoning:
      "Causes a hard client crash (desktop exit) in a competitive ranked flow, blocks party play, and results in direct progression loss (RP deduction). Reproducible twice in one day.",
    recommendedTestScenarios: [
      "Trigger a brief network drop (5–15 seconds) on the post-match summary screen and rejoin the existing squad lobby.",
      "Verify whether ranked points (RP) are preserved or refunded when a player disconnects after match completion.",
      "Test squad rejoin across both party leader and non-leader roles on Windows PC.",
      "Confirm crash logs / CrashReporter dump capture is generated if the lobby handshake fails."
    ],
    missingInformation: [
      "Exact disconnect trigger (ISP drop, server kick, or alt-tab timeout) was not specified.",
      "Crash error code or Windows Event Viewer log was not provided.",
      "GPU driver version and RAM configuration were not mentioned."
    ],
    screenshotUrl: null,
    screenshotName: null,
    screenshotObservations: null
  },
  {
    id: "BS-1002",
    isSample: true,
    createdAt: "2026-12-27T09:45:00.000Z",
    gameName: "Ironhaven Ops",
    platform: "PlayStation 5",
    buildVersion: "v2.0.1-rc",
    source: "Demo Dataset",
    category: "Collision & Map",
    status: "Open",
    aiAnalyzed: true,
    originalFeedback:
      "On the Ironhaven map, near the west cargo warehouse stairs, if you slide-cancel into the wall corner your character clips right through the floor and falls under the map until you die out of bounds.",
    detectedLanguage: "English",
    title: "Player clips beneath cargo warehouse floor via slide-cancel on Ironhaven",
    description:
      "A collision geometry defect exists near the west cargo warehouse staircase on the Ironhaven map. Performing a slide-cancel into the adjacent wall corner allows the player model to clip through the floor mesh, falling beneath the map boundary until an out-of-bounds elimination occurs.",
    stepsToReproduce: [
      { step: "Load into a match on the Ironhaven map.", isSuggested: false },
      { step: "Navigate to the west cargo warehouse staircase corner.", isSuggested: false },
      { step: "Sprint and perform a slide-cancel directly into the wall corner seam.", isSuggested: false },
      { step: "Verify whether the player camera and hitbox pass beneath the warehouse floor.", isSuggested: true }
    ],
    expectedBehaviour:
      "Solid wall and floor collision volumes should block the player during slide animations and keep the character above the playable surface.",
    actualBehaviour:
      "The character clips through the floor collision seam, falls below the map geometry, and dies from the out-of-bounds kill volume.",
    severity: "High",
    severityReasoning:
      "Major collision/physics break that kills the player unexpectedly and could also be exploited to gain unfair sightlines beneath the map before hitting the kill plane.",
    recommendedTestScenarios: [
      "Repeat slide, slide-cancel, and crouch-spam transitions along every corner seam of the west cargo warehouse stairs.",
      "Test collision bounds across multiple character operators/hitboxes and movement speed perks.",
      "Inspect the east cargo warehouse and symmetric staircase prefabs for the same collision gap.",
      "Verify out-of-bounds recovery or kill-plane trigger height under the Ironhaven floor."
    ],
    missingInformation: [
      "Exact operator/character used during the clip was not stated.",
      "Reproduction rate (every attempt vs occasional) was not mentioned."
    ],
    screenshotUrl: null,
    screenshotName: null,
    screenshotObservations: null
  },
  {
    id: "BS-1003",
    isSample: true,
    createdAt: "2026-12-26T18:10:00.000Z",
    gameName: "Striker Protocol",
    platform: "Mobile (Android)",
    buildVersion: "v1.4.2",
    source: "Demo Dataset",
    category: "Multiplayer Sync",
    status: "Open",
    aiAnalyzed: true,
    originalFeedback:
      "Yaar jab ping thoda spike hota hai (around 160ms), gun ka reload animation poora chalta hai lekin ammo counter 0 pe hi atka rehta hai. Fir dubara reload dabana padta hai fight ke beech mein.",
    detectedLanguage: "Hinglish",
    title: "Reload animation completes without refilling magazine during high-ping spikes (~160 ms)",
    description:
      "During moderate latency spikes (approximately 160 ms ping), the weapon reload animation plays to completion on the client, but the ammunition counter remains stuck at 0. Players must manually trigger reload a second time during combat. This report was translated from Hinglish feedback.",
    stepsToReproduce: [
      { step: "Join a live multiplayer match on Android with elevated latency (~160 ms ping or network jitter).", isSuggested: false },
      { step: "Empty a weapon magazine to 0 rounds during a gunfight.", isSuggested: false },
      { step: "Trigger reload and allow the full reload animation to finish.", isSuggested: false },
      { step: "Observe that the ammo HUD remains at 0 and the weapon cannot fire until reload is pressed again.", isSuggested: false },
      { step: "Re-test with packet loss simulation (2–5%) to isolate latency vs packet drop.", isSuggested: true }
    ],
    expectedBehaviour:
      "Once the reload animation finishes, server confirmation and client prediction should synchronize so the magazine refills reliably and allows firing.",
    actualBehaviour:
      "The client plays the entire reload animation, yet ammo remains at 0 until the player manually presses reload again.",
    severity: "Medium",
    severityReasoning:
      "Does not crash the game and has a manual workaround (pressing reload again), but significantly hurts combat responsiveness and fairness for players on fluctuating mobile networks.",
    recommendedTestScenarios: [
      "Simulate 150–220 ms latency and 3% packet loss using a network conditioner while performing tactical and empty reloads.",
      "Compare behaviour across multiple weapon classes (AR, SMG, shotgun) to see if animation cancel timing differs.",
      "Check whether firing immediately after reload triggers a client-server ammo desync correction.",
      "Verify HUD ammo counter updates cleanly once the server ACK packet arrives late."
    ],
    missingInformation: [
      "Specific weapon name(s) affected were not specified.",
      "Android device model and connection type (Wi-Fi vs 4G/5G) were not provided."
    ],
    screenshotUrl: null,
    screenshotName: null,
    screenshotObservations: null
  },
  {
    id: "BS-1004",
    isSample: true,
    createdAt: "2026-12-26T14:30:00.000Z",
    gameName: "Ironhaven Ops",
    platform: "PC (Windows)",
    buildVersion: "v2.0.0",
    source: "Demo Dataset",
    category: "UI & Settings",
    status: "Open",
    aiAnalyzed: true,
    originalFeedback:
      "Every time I restart the game, my Master Volume slider goes back to 100% even though I saved it at 30%. Super annoying for headphones users.",
    detectedLanguage: "English",
    title: "Master Volume setting resets to 100% after game restart",
    description:
      "Player audio configuration changes are not persisting across client restarts. Specifically, lowering the Master Volume slider to 30% and saving does not persist; upon relaunching the game, the slider resets to the default 100% level.",
    stepsToReproduce: [
      { step: "Launch Ironhaven Ops on PC and open the Audio Settings menu.", isSuggested: true },
      { step: "Change the Master Volume slider from 100% to 30% and apply/save settings.", isSuggested: false },
      { step: "Close the game completely and relaunch it.", isSuggested: false },
      { step: "Return to Audio Settings and check the Master Volume value.", isSuggested: true }
    ],
    expectedBehaviour:
      "The saved Master Volume value (30%) should persist in the user's configuration file and reload automatically on subsequent launches.",
    actualBehaviour:
      "Master Volume reverts to 100% every time the game restarts.",
    severity: "Low",
    severityReasoning:
      "Non-blocking quality-of-life/settings persistence bug with an immediate manual workaround (adjusting volume per session or OS mixer). Still worth fixing quickly due to headphone comfort.",
    recommendedTestScenarios: [
      "Change Master, SFX, Music, and Voice Chat sliders individually, restart the client, and verify which keys persist in the config file.",
      "Confirm the local config file is writable and not flagged read-only or overwritten by cloud sync on startup.",
      "Verify whether hitting Apply vs pressing Esc triggers the settings write callback properly."
    ],
    missingInformation: [
      "Whether other audio/graphics settings also reset on restart was not stated.",
      "Whether Steam/cloud settings sync is enabled was not mentioned."
    ],
    screenshotUrl: null,
    screenshotName: null,
    screenshotObservations: null
  }
];

// Helper to build compact, honest, clearly labelled synthetic Project Nova demonstration reports
function novaReport({
  id,
  createdAt,
  platform,
  buildVersion,
  source,
  category,
  detectedLanguage,
  severity,
  severityReasoning,
  title,
  feedback,
  description,
  expected,
  actual,
  steps,
  scenarios,
  missing
}) {
  return {
    id,
    isSample: true,
    createdAt,
    gameName: "Project Nova",
    platform: platform || "Unspecified Platform",
    buildVersion: buildVersion || "",
    source,
    category,
    status: "Open",
    aiAnalyzed: true,
    originalFeedback: feedback,
    detectedLanguage,
    title,
    description,
    stepsToReproduce: steps,
    expectedBehaviour: expected,
    actualBehaviour: actual,
    severity,
    severityReasoning,
    recommendedTestScenarios: scenarios,
    missingInformation: missing,
    screenshotUrl: null,
    screenshotName: null,
    screenshotObservations: null
  };
}

// 43 synthetic Project Nova reports spanning Build 2.3 (baseline) and Build 2.4 (latest release)
export const projectNovaSampleReports = [
  // ---- REWARDS & ECONOMY: Build 2.3 (3 baseline reports) ----
  novaReport({
    id: "PN-2001",
    createdAt: "2026-12-13T10:15:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.3",
    source: "Support Ticket",
    category: "Rewards & Economy",
    detectedLanguage: "English",
    severity: "Minor",
    severityReasoning: "Reward appeared after relaunching the client; temporary display lag rather than confirmed loss.",
    title: "Match coins delayed until client restart on Build 2.3",
    feedback: "Won a ranked match and my 250 coins didn't show up right away. They appeared only after I closed and reopened the app.",
    description: "Post-match coin reward took a full client restart to appear in the wallet balance on Project Nova 2.3.",
    expected: "Earned match coins should reflect immediately on the post-match summary and wallet header.",
    actual: "Wallet balance remained unchanged until restarting the game.",
    steps: [
      { step: "Win a ranked match on Project Nova Build 2.3.", isSuggested: false },
      { step: "Check the top-bar coin balance immediately after returning to the lobby.", isSuggested: true },
      { step: "Restart the client and observe the delayed coin update.", isSuggested: false }
    ],
    scenarios: ["Verify wallet balance refresh callback immediately after post-match return.", "Check API latency logs for reward settlement on Android."],
    missing: ["Android device model and OS version", "Network type (Wi-Fi vs mobile data)"]
  }),
  novaReport({
    id: "PN-2002",
    createdAt: "2026-12-15T14:40:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.3",
    source: "Discord",
    category: "Rewards & Economy",
    detectedLanguage: "Hinglish",
    severity: "Minor",
    severityReasoning: "Daily crate reward button required a second tap; coins were credited eventually.",
    title: "Daily reward claim button needed two clicks to grant coins",
    feedback: "Daily reward claim karne pe pehli baar coins nahi mile, dobara click kiya tab balance update hua.",
    description: "Player reported the daily reward claim action did not credit coins on the first click, succeeding on retry. Translated from Hinglish.",
    expected: "A single click on the daily reward button should immediately grant coins and disable repeat claims.",
    actual: "First click produced no balance update; clicking again updated the coins.",
    steps: [
      { step: "Open the daily rewards panel.", isSuggested: true },
      { step: "Click Claim on an available daily reward.", isSuggested: false },
      { step: "Observe coin count stays unchanged until clicked a second time.", isSuggested: false }
    ],
    scenarios: ["Test idempotency and response handling on daily reward claim requests."],
    missing: ["Whether the reward was granted once or twice on second click"]
  }),
  novaReport({
    id: "PN-2003",
    createdAt: "2026-12-17T19:05:00.000Z",
    platform: "Mobile (iOS)",
    buildVersion: "2.3",
    source: "App Store Review",
    category: "Rewards & Economy",
    detectedLanguage: "English",
    severity: "Unknown",
    severityReasoning: "Insufficient detail to verify if currency was permanently lost or delayed.",
    title: "Event bonus coins allegedly missing after match end",
    feedback: "Finished the weekend event match and didn't see the bonus coins reward anywhere.",
    description: "Brief App Store review stating weekend event bonus coins were not visible after completing a match.",
    expected: "Eligible event bonus coins should be displayed and credited after match completion.",
    actual: "Player reports bonus coins did not appear.",
    steps: [
      { step: "Complete a weekend event match on iOS Build 2.3.", isSuggested: false },
      { step: "Check the event tab and currency balance.", isSuggested: true }
    ],
    scenarios: ["Verify event bonus eligibility criteria and post-match summary display."],
    missing: ["Whether event reward was already claimed earlier", "iOS device model and screenshot"]
  }),

  // ---- REWARDS & ECONOMY: Build 2.4 (11 reports — sharp post-release spike!) ----
  novaReport({
    id: "PN-2004",
    createdAt: "2026-12-20T09:12:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "Support Ticket",
    category: "Rewards & Economy",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Repeatable loss of earned currency affects core live-service progression loop.",
    title: "Coins disappeared from wallet after claiming match reward on 2.4",
    feedback: "My coins disappeared! I won 3 matches, claimed the reward screen, saw 600 coins briefly, then after going to the lobby my balance dropped back to what it was before.",
    description: "Player states match reward coins briefly flashed in the UI after claiming, then reverted to the previous balance upon entering the lobby on Build 2.4.",
    expected: "Claimed match coins (600) should persist across lobby transitions and restarts.",
    actual: "Balance appeared briefly then reverted to the pre-match total.",
    steps: [
      { step: "Win matches and proceed to the reward claim screen on Build 2.4.", isSuggested: false },
      { step: "Claim the reward and note the updated coin total.", isSuggested: false },
      { step: "Return to the lobby and verify the coin balance.", isSuggested: false }
    ],
    scenarios: ["Check client optimistic coin update vs server ledger persistence response.", "Reproduce reward claim -> immediate lobby navigation flow on Android 2.4."],
    missing: ["Account ID / match ID timestamps", "Whether coins returned after app relaunch"]
  }),
  novaReport({
    id: "PN-2005",
    createdAt: "2026-12-20T15:30:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.4",
    source: "Steam Review",
    category: "Rewards & Economy",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Multiple matches without receiving rewards directly breaks player progression.",
    title: "Match rewards not received after winning on Build 2.4",
    feedback: "Since the 2.4 patch I didn't receive my match reward twice today. Victory screen shows +200 gold but wallet never increases.",
    description: "Two victory screens showed +200 gold earned, yet the player's wallet did not increment after upgrading to Build 2.4.",
    expected: "Post-match victory reward (+200 gold) should be persisted and reflected in the wallet.",
    actual: "Wallet balance stayed unchanged after two won matches.",
    steps: [
      { step: "Win a match on PC Build 2.4.", isSuggested: false },
      { step: "Check the victory screen showing +200 gold.", isSuggested: false },
      { step: "Inspect wallet balance afterward.", isSuggested: false }
    ],
    scenarios: ["Compare Build 2.3 and Build 2.4 post-match reward settlement RPC payloads.", "Check backend error logs for failed reward write transactions on PC."],
    missing: ["Game mode (ranked vs casual)", "Screenshot of wallet before/after"]
  }),
  novaReport({
    id: "PN-2006",
    createdAt: "2026-12-21T08:45:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "Discord",
    category: "Rewards & Economy",
    detectedLanguage: "Hinglish",
    severity: "Major",
    severityReasoning: "Both currency loss and UI freeze occur during reward claim interaction.",
    title: "Game freezes when collecting match reward and coins are not credited",
    feedback: "Bhai update 2.4 ke baad match jeet ke jab reward collect karta hoon, game freeze ho jaata hai aur coins bhi add nahi hote.",
    description: "After updating to Build 2.4, attempting to collect post-match rewards causes the game to freeze and fails to add coins. Translated from Hinglish.",
    expected: "Collecting match rewards should smoothly play the reward animation and add coins without freezing.",
    actual: "Game freezes on collection and coins are not added to balance.",
    steps: [
      { step: "Win a match on Android Build 2.4.", isSuggested: false },
      { step: "Tap collect/claim on the reward prompt.", isSuggested: false },
      { step: "Observe the screen freeze and unchanged coin balance.", isSuggested: false }
    ],
    scenarios: ["Profile UI main-thread blocking during reward claim animation and network call.", "Verify server logs for reward claim timeouts coinciding with client freezes."],
    missing: ["Device model and RAM", "Whether the freeze required force-closing the app"]
  }),
  novaReport({
    id: "PN-2007",
    createdAt: "2026-12-21T18:22:00.000Z",
    platform: "PlayStation 5",
    buildVersion: "2.4",
    source: "Support Ticket",
    category: "Rewards & Economy",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Rewards failing to persist across restarts damages player trust in economy state.",
    title: "Rewards not saved after matches when returning to main menu",
    feedback: "Rewards are not being saved after matches on PS5 since patch 2.4. I unlocked a badge and 300 coins, closed the game, and both were gone.",
    description: "PS5 player reports unlocked badge and 300 coins earned post-match did not persist after closing the game on Build 2.4.",
    expected: "Match coins and unlocked badges should be durably saved to the backend profile before showing confirmation.",
    actual: "Both rewards were missing after relaunching the game.",
    steps: [
      { step: "Complete a match earning coins and a badge on PS5 Build 2.4.", isSuggested: false },
      { step: "Close the game and relaunch it.", isSuggested: false },
      { step: "Check wallet balance and unlocked badges.", isSuggested: false }
    ],
    scenarios: ["Verify backend transaction commit order for rewards + badges on PS5 Build 2.4."],
    missing: ["Time elapsed between match end and closing the game"]
  }),
  novaReport({
    id: "PN-2008",
    createdAt: "2026-12-22T11:05:00.000Z",
    platform: "Mobile (iOS)",
    buildVersion: "2.4",
    source: "App Store Review",
    category: "Rewards & Economy",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Repeated reward claim spinner followed by vanished currency disrupts core loop.",
    title: "Reward screen hangs on spinner and drops claimed coins on iOS",
    feedback: "Game freezes with a spinning icon when collecting rewards after a match, then kicks back to lobby with zero new coins.",
    description: "iOS player reports an indefinite loading/freeze state on the reward claim screen followed by returning to the lobby without coins credited.",
    expected: "Reward claim should complete within normal network timeout and credit the earned coins.",
    actual: "Screen freezes/spins during claim and returns to lobby with no reward added.",
    steps: [
      { step: "Enter the reward claim screen post-match on iOS Build 2.4.", isSuggested: false },
      { step: "Tap collect reward and wait for the spinner.", isSuggested: false },
      { step: "Verify coin total upon returning to lobby.", isSuggested: true }
    ],
    scenarios: ["Simulate slow/failed HTTP response on the reward-claim endpoint to verify client retry & timeout handling."],
    missing: ["iOS version and Wi-Fi vs cellular signal strength"]
  }),
  novaReport({
    id: "PN-2009",
    createdAt: "2026-12-23T07:50:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "In-Game Feedback",
    category: "Rewards & Economy",
    detectedLanguage: "Hinglish",
    severity: "Major",
    severityReasoning: "Reward coins missing from inbox claim after patch 2.4.",
    title: "Inbox reward coins fail to credit after tapping Claim All",
    feedback: "Inbox se coins claim kiye lekin wallet mein ek bhi coin add nahi hua. Message bhi inbox se hat gaya!",
    description: "After tapping claim in the inbox, the reward message was consumed/removed without adding coins to the wallet. Translated from Hinglish.",
    expected: "Claimed inbox message should atomically add coins before marking the message claimed/removed.",
    actual: "Message disappeared from inbox while coin balance stayed unchanged.",
    steps: [
      { step: "Open the in-game inbox with a coin reward message.", isSuggested: false },
      { step: "Tap Claim / Claim All.", isSuggested: false },
      { step: "Check inbox and coin balance.", isSuggested: false }
    ],
    scenarios: ["Test transactional atomicity between inbox consumption and wallet ledger crediting."],
    missing: ["Exact reward type (daily, season, or compensation)", "Whether coins appeared later"]
  }),
  novaReport({
    id: "PN-2010",
    createdAt: "2026-12-23T16:10:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.4",
    source: "Reddit",
    category: "Rewards & Economy",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Affects battle pass reward claiming after patch 2.4.",
    title: "Battle pass tier coins disappear after claiming reward tier",
    feedback: "Anyone else lose their battle pass coins on 2.4? I clicked claim on tier 12, UI froze for 2 seconds, and the tier shows claimed with no coins added.",
    description: "Player reports a brief UI freeze when claiming a battle pass tier reward; the tier transitioned to Claimed without crediting coins.",
    expected: "Battle pass tier claim should credit coins reliably and mark tier claimed only after server confirmation.",
    actual: "UI froze briefly, tier marked claimed, coin balance unchanged.",
    steps: [
      { step: "Open Battle Pass on PC Build 2.4.", isSuggested: true },
      { step: "Claim tier 12 coin reward.", isSuggested: false },
      { step: "Check tier status and wallet balance.", isSuggested: false }
    ],
    scenarios: ["Audit battle pass claim endpoint and client timeout/freeze handling.", "Check whether reward claim shares the same service path as post-match rewards."],
    missing: ["Player ID for ledger audit"]
  }),
  novaReport({
    id: "PN-2011",
    createdAt: "2026-12-24T12:00:00.000Z",
    platform: "Xbox Series X|S",
    buildVersion: "2.4",
    source: "Support Ticket",
    category: "Rewards & Economy",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Missing match currency replicated across console platform.",
    title: "Coins missing after completing co-op mission on Xbox 2.4",
    feedback: "Completed two co-op missions on Xbox Series X after installing 2.4. Zero coins saved to my account even though mission complete popped up.",
    description: "Xbox Series X player did not receive coin rewards after completing two co-op missions on Build 2.4.",
    expected: "Completing co-op missions should credit the promised coin reward to the account.",
    actual: "Mission complete banner displayed, but coin balance did not increase.",
    steps: [
      { step: "Complete a co-op mission on Xbox Series X Build 2.4.", isSuggested: false },
      { step: "Check wallet balance after returning to hub.", isSuggested: true }
    ],
    scenarios: ["Verify co-op mission reward settlement across Xbox, PS5, PC, and mobile in Build 2.4."],
    missing: ["Specific mission names and timestamps"]
  }),
  novaReport({
    id: "PN-2012",
    createdAt: "2026-12-25T10:35:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "In-Game Feedback",
    category: "Rewards & Economy",
    detectedLanguage: "Hinglish",
    severity: "Major",
    severityReasoning: "Currency deduction/missing reward impacts economy trust.",
    title: "Match win reward vanished right after claim animation",
    feedback: "Match jeetne ke baad reward claim kiya, coins dikh rahe the par lobby mein aate hi gayab ho gaye.",
    description: "Coins appeared briefly on the post-match reward screen after claiming, then disappeared upon entering the lobby. Translated from Hinglish.",
    expected: "Claimed win reward coins should stay in the player's balance when entering the lobby.",
    actual: "Coins vanished from balance right after returning to lobby.",
    steps: [
      { step: "Win a match and claim the post-match reward on Android Build 2.4.", isSuggested: false },
      { step: "Return to the lobby and inspect coin balance.", isSuggested: false }
    ],
    scenarios: ["Trace client-side cache overwrite when lobby fetches profile state right after claim."],
    missing: ["Amount of coins missing", "Device model"]
  }),
  novaReport({
    id: "PN-2013",
    createdAt: "2026-12-26T09:05:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.4",
    source: "Discord",
    category: "Rewards & Economy",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Appears correlated with Build 2.4 reward claim pipeline issues.",
    title: "Reward chest collection freezes game client for ~5 seconds",
    feedback: "Collecting the post-match reward chest freezes the entire game for about 5 seconds and half the time the reward doesn't show up in inventory.",
    description: "Player reports a ~5-second client freeze during post-match chest collection, accompanied by intermittent missing rewards.",
    expected: "Reward chest should open smoothly with instant inventory persistence.",
    actual: "Client hangs for ~5 seconds and rewards fail to appear roughly half the time.",
    steps: [
      { step: "Open the post-match reward chest on PC Build 2.4.", isSuggested: false },
      { step: "Observe the ~5 second freeze and check inventory afterward.", isSuggested: false }
    ],
    scenarios: ["Check whether synchronous reward API call or animation asset load stalls the main thread."],
    missing: ["Match logs and PC specs"]
  }),
  novaReport({
    id: "PN-2014",
    createdAt: "2026-12-26T20:18:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "Support Ticket",
    category: "Rewards & Economy",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Direct progression & currency discrepancy reported after 2.4.",
    title: "Currency rewards not persisting after weekly challenge completion",
    feedback: "Finished weekly challenge and claimed 500 coins, restarted the game and my balance was back to 1200 instead of 1700.",
    description: "Weekly challenge coin reward (+500) appeared lost upon restarting the game on Build 2.4.",
    expected: "Claimed weekly challenge coins (500) should persist across restarts (1700 total).",
    actual: "Balance reverted to 1200 after restart.",
    steps: [
      { step: "Complete a weekly challenge and claim the 500 coin reward.", isSuggested: false },
      { step: "Restart the game and inspect wallet balance.", isSuggested: false }
    ],
    scenarios: ["Audit backend persistence for weekly challenge claims vs match claims on Build 2.4."],
    missing: ["Exact challenge title", "UTC timestamp of claim"]
  }),

  // ---- CHARACTER FREEZE / SOFTLOCK: Build 2.3 (2 baseline reports) ----
  novaReport({
    id: "PN-2015",
    createdAt: "2026-12-14T11:30:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.3",
    source: "Discord",
    category: "Freeze & Stability",
    detectedLanguage: "English",
    severity: "Minor",
    severityReasoning: "Occasional brief input lock reported; resolved by pressing Esc twice.",
    title: "Brief character movement lock after closing inventory on 2.3",
    feedback: "Once in a while after closing the inventory menu my character gets stuck for a second until I press Esc again.",
    description: "Intermittent input lock when returning from the inventory menu on Build 2.3, cleared by toggling Esc.",
    expected: "Closing inventory should restore character movement input immediately.",
    actual: "Character briefly ignores movement keys until Esc is toggled.",
    steps: [
      { step: "Open and close the inventory menu during gameplay on PC 2.3.", isSuggested: false },
      { step: "Try moving immediately with WASD.", isSuggested: true }
    ],
    scenarios: ["Verify UI focus state releases cleanly when inventory closes."],
    missing: ["Repro frequency"]
  }),
  novaReport({
    id: "PN-2016",
    createdAt: "2026-12-18T17:15:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.3",
    source: "In-Game Feedback",
    category: "Freeze & Stability",
    detectedLanguage: "Hinglish",
    severity: "Minor",
    severityReasoning: "Single brief animation hang reported on older baseline build.",
    title: "Character animation temporarily stalls while vaulting obstacle",
    feedback: "Kabhi kabhi deewar jump karte waqt character 1 second ke liye ruk jaata hai.",
    description: "Occasional 1-second character stall during wall vault animation on Android Build 2.3. Translated from Hinglish.",
    expected: "Vault animation should play smoothly without halting movement.",
    actual: "Character stalls briefly mid-vault.",
    steps: [
      { step: "Approach a climbable wall and trigger vault on Android 2.3.", isSuggested: true },
      { step: "Observe brief stall during animation.", isSuggested: false }
    ],
    scenarios: ["Check vault state machine exit transitions on Android."],
    missing: ["Specific map/wall location", "Device model"]
  }),

  // ---- CHARACTER FREEZE / SOFTLOCK: Build 2.4 (8 reports — emerging jump!) ----
  novaReport({
    id: "PN-2017",
    createdAt: "2026-12-20T12:15:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "In-Game Feedback",
    category: "Freeze & Stability",
    detectedLanguage: "Hinglish",
    severity: "Major",
    severityReasoning: "Character becomes completely unresponsive mid-match on 2.4.",
    title: "Character completely freezes and ignores controls after respawn",
    feedback: "Bhai respawn hone ke baad mera character jam ho gaya, joystick hil hi nahi raha tha aur main match mein khada reh gaya.",
    description: "Following respawn on Android Build 2.4, the player character stopped responding to joystick movement inputs. Translated from Hinglish.",
    expected: "Controls should respond immediately after respawn.",
    actual: "Character remained frozen in place with unresponsive controls.",
    steps: [
      { step: "Get eliminated and respawn in a match on Android Build 2.4.", isSuggested: false },
      { step: "Attempt to move using the joystick.", isSuggested: false }
    ],
    scenarios: ["Test input listener rebinding immediately after respawn fade-in.", "Check whether camera/shoot buttons remain active when movement locks."],
    missing: ["Match mode and map", "Whether pause menu unlocked movement"]
  }),
  novaReport({
    id: "PN-2018",
    createdAt: "2026-12-21T10:05:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.4",
    source: "Steam Review",
    category: "Freeze & Stability",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Hard player softlock requiring match exit.",
    title: "Avatar frozen in place mid-match while audio continues playing",
    feedback: "My character got stuck and froze in the middle of the match. Sounds and other players kept moving around me, but my avatar couldn't move or shoot.",
    description: "Player character froze mid-match on PC Build 2.4 while ambient audio and other players continued normally, indicating a local input/state softlock rather than full OS crash.",
    expected: "Player avatar should continue responding to movement and combat inputs throughout the match.",
    actual: "Avatar froze in place while match simulation continued around the player.",
    steps: [
      { step: "Enter a multiplayer match on PC Build 2.4.", isSuggested: true },
      { step: "Play until character stops responding to inputs while match continues.", isSuggested: true }
    ],
    scenarios: ["Log player input state flags and UI modal overlays during softlock events.", "Distinguish local input freeze from server disconnect."],
    missing: ["Action immediately preceding the freeze", "Repro rate"]
  }),
  novaReport({
    id: "PN-2019",
    createdAt: "2026-12-22T09:40:00.000Z",
    platform: "Mobile (iOS)",
    buildVersion: "2.4",
    source: "App Store Review",
    category: "Freeze & Stability",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Forces players to quit match when screen locks.",
    title: "Character locks up when opening quick-chat wheel on iOS 2.4",
    feedback: "Ever since the new update, my character freezes completely whenever I tap the quick-chat wheel during a fight. Had to restart the app twice.",
    description: "Opening the quick-chat wheel during combat reportedly locks character controls completely on iOS Build 2.4, requiring an app restart.",
    expected: "Dismissing the quick-chat wheel should restore movement and aim immediately.",
    actual: "Character remains frozen until the app is restarted.",
    steps: [
      { step: "Join a match on iOS Build 2.4.", isSuggested: true },
      { step: "Tap the quick-chat wheel during combat.", isSuggested: false },
      { step: "Try moving or aiming afterward.", isSuggested: false }
    ],
    scenarios: ["Audit UI input capture stack when quick-chat wheel opens/closes during hitstun or combat."],
    missing: ["iPhone model and iOS version"]
  }),
  novaReport({
    id: "PN-2020",
    createdAt: "2026-12-22T20:15:00.000Z",
    platform: "PlayStation 5",
    buildVersion: "2.4",
    source: "Support Ticket",
    category: "Freeze & Stability",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Softlock prevents movement after match lobby transition.",
    title: "Controls unresponsive after loading into arena on PS5 Build 2.4",
    feedback: "Loaded into the match on PS5 and my character was completely unresponsive for 15+ seconds while the timer started ticking.",
    description: "PS5 player reports character controls remaining unresponsive for over 15 seconds after loading into an arena match on Build 2.4.",
    expected: "Controller inputs should become active as soon as match start countdown completes.",
    actual: "Character remained frozen/unresponsive for 15+ seconds into live match time.",
    steps: [
      { step: "Queue and load into an arena match on PS5 Build 2.4.", isSuggested: false },
      { step: "Attempt controller movement once the match timer begins.", isSuggested: false }
    ],
    scenarios: ["Check controller focus release after loading screen transition on PS5."],
    missing: ["Specific arena map name", "Whether issue persisted past 15 seconds"]
  }),
  novaReport({
    id: "PN-2021",
    createdAt: "2026-12-23T13:50:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "Discord",
    category: "Freeze & Stability",
    detectedLanguage: "Hinglish",
    severity: "Major",
    severityReasoning: "Movement lock forces player exit mid-match.",
    title: "Screen and character freeze right after pressing interact button",
    feedback: "Yaar loot box open karne jaise hi button dabaya, character wahin atak gaya aur screen freeze ho gayi. Back bhi kaam nahi kar raha tha.",
    description: "Player states pressing the interact button on a loot box caused both the character and screen to lock up with non-functional back navigation. Translated from Hinglish.",
    expected: "Interacting with a loot box should smoothly open the item prompt without freezing the screen.",
    actual: "Character stuck in place, screen frozen, back button unresponsive.",
    steps: [
      { step: "Approach a loot box in a match on Android Build 2.4.", isSuggested: true },
      { step: "Tap the interact button.", isSuggested: false },
      { step: "Observe the screen and character lock.", isSuggested: false }
    ],
    scenarios: ["Inspect interact modal trigger and reward/loot state sync on Build 2.4."],
    missing: ["Specific map/location", "Device model"]
  }),
  novaReport({
    id: "PN-2022",
    createdAt: "2026-12-24T17:45:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.4",
    source: "Reddit",
    category: "Freeze & Stability",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Recurring player freeze reported by multiple players post-2.4.",
    title: "Player stuck mid-animation after dodging on Build 2.4",
    feedback: "After 2.4 my character randomly gets locked mid-dodge animation and slides slowly without letting me cancel or attack.",
    description: "Intermittent animation state lock occurring mid-dodge on PC Build 2.4, preventing cancels or attacks.",
    expected: "Dodge animation should cleanly exit into idle/run/attack states.",
    actual: "Character stays locked in dodge pose with no attack/cancel response.",
    steps: [
      { step: "Trigger dodge repeatedly during combat on PC Build 2.4.", isSuggested: true },
      { step: "Observe animation failing to exit cleanly.", isSuggested: false }
    ],
    scenarios: ["Stress-test animation state machine transitions between dodge, attack, and hitstun."],
    missing: ["Character/class used", "Repro rate"]
  }),
  novaReport({
    id: "PN-2023",
    createdAt: "2026-12-25T15:10:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "In-Game Feedback",
    category: "Freeze & Stability",
    detectedLanguage: "Hinglish",
    severity: "Unknown",
    severityReasoning: "Short complaint lacking repro context, timing, and recovery details.",
    title: "Player reports character getting stuck frequently after update",
    feedback: "Update ke baad character baar baar stuck ho jata hai aur hil nahi pata.",
    description: "Concise Hinglish report stating the character repeatedly gets stuck and cannot move after updating to Build 2.4.",
    expected: "Character movement should remain smooth and responsive after updating.",
    actual: "Character repeatedly freezes/sticks and cannot move.",
    steps: [
      { step: "Play a match on Android Build 2.4.", isSuggested: true },
      { step: "Observe character getting stuck and losing movement control.", isSuggested: false }
    ],
    scenarios: ["Correlate timestamps with PN-2017/PN-2018/PN-2021 softlock telemetry."],
    missing: ["Trigger action before getting stuck", "Map/mode", "Device model and OS version"]
  }),
  novaReport({
    id: "PN-2024",
    createdAt: "2026-12-26T16:40:00.000Z",
    platform: "Xbox Series X|S",
    buildVersion: "2.4",
    source: "Support Ticket",
    category: "Freeze & Stability",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Post-match UI freeze blocks players from returning to lobby.",
    title: "Game hangs after match summary preventing return to hub",
    feedback: "After finishing a match, the screen stays frozen on the victory pose and refuses to let me press A to continue back to the hub.",
    description: "Xbox player reports the game hangs on the post-match victory pose with the Continue button unresponsive on Build 2.4.",
    expected: "Pressing A should dismiss the victory screen and return to the hub.",
    actual: "Screen remains stuck on victory pose with no button response.",
    steps: [
      { step: "Finish a match on Xbox Series X Build 2.4.", isSuggested: false },
      { step: "Wait on the victory pose screen and press A.", isSuggested: false }
    ],
    scenarios: ["Check whether post-match victory freeze overlaps with reward settlement timeout."],
    missing: ["Whether coins were credited after rebooting"]
  }),

  // ---- LOGIN & AUTH: Build 2.3 (3 baseline) vs Build 2.4 (3 steady — UNRELATED to rewards!) ----
  novaReport({
    id: "PN-2025",
    createdAt: "2026-12-12T09:00:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.3",
    source: "Support Ticket",
    category: "Login & Auth",
    detectedLanguage: "English",
    severity: "Minor",
    severityReasoning: "Workaround available by requesting OTP again.",
    title: "OTP verification SMS delayed during login on Android 2.3",
    feedback: "Login OTP takes almost 2 minutes to arrive when signing in with my phone number.",
    description: "Player experienced delayed OTP delivery (~2 minutes) during phone-number sign-in on Build 2.3.",
    expected: "OTP SMS should arrive within seconds.",
    actual: "OTP delivery delayed by ~2 minutes.",
    steps: [
      { step: "Open login screen and choose phone number sign-in.", isSuggested: false },
      { step: "Wait for OTP SMS.", isSuggested: false }
    ],
    scenarios: ["Monitor SMS gateway delivery times by region/carrier."],
    missing: ["Country/carrier information"]
  }),
  novaReport({
    id: "PN-2026",
    createdAt: "2026-12-16T08:25:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.3",
    source: "Discord",
    category: "Login & Auth",
    detectedLanguage: "Hinglish",
    severity: "Minor",
    severityReasoning: "Requires re-entering credentials occasionally; no account loss.",
    title: "Session expires unexpectedly prompting login again",
    feedback: "Har do din mein logout ho jaata hai aur dubara password daalna padta hai Steam launcher pe.",
    description: "PC player reports being logged out every couple of days, requiring manual re-authentication. Translated from Hinglish.",
    expected: "Authenticated session token should refresh automatically.",
    actual: "Session logs out every ~2 days requiring password re-entry.",
    steps: [
      { step: "Sign in on PC launcher Build 2.3 and stay logged in.", isSuggested: true },
      { step: "Relaunch game after ~48 hours.", isSuggested: false }
    ],
    scenarios: ["Verify refresh token TTL and silent renewal flow."],
    missing: ["Whether Remember Me was enabled"]
  }),
  novaReport({
    id: "PN-2027",
    createdAt: "2026-12-19T07:45:00.000Z",
    platform: "Mobile (iOS)",
    buildVersion: "2.3",
    source: "App Store Review",
    category: "Login & Auth",
    detectedLanguage: "English",
    severity: "Minor",
    severityReasoning: "Google sign-in popup workaround exists via Apple ID.",
    title: "Google sign-in button occasionally shows cancelled error on iOS",
    feedback: "When I tap Sign in with Google on iOS it says login cancelled even though I didn't press cancel.",
    description: "Spurious 'login cancelled' message reported during OAuth flow on iOS Build 2.3.",
    expected: "OAuth sheet should open cleanly and complete sign-in.",
    actual: "Cancelled error displays immediately.",
    steps: [
      { step: "Tap Sign in with Google on iOS Build 2.3.", isSuggested: false },
      { step: "Observe error popup.", isSuggested: true }
    ],
    scenarios: ["Verify OAuth redirect URI and WKWebView cookie settings on iOS."],
    missing: ["iOS version"]
  }),
  novaReport({
    id: "PN-2028",
    createdAt: "2026-12-21T06:55:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "Support Ticket",
    category: "Login & Auth",
    detectedLanguage: "Hinglish",
    severity: "Major",
    severityReasoning: "Prevents user from signing into their account.",
    title: "Login OTP error rejects valid code during sign-in",
    feedback: "Login karte waqt sahi OTP daalne par bhi invalid code error aa raha hai.",
    description: "Player cannot sign in via phone OTP because valid codes are rejected as invalid on Android Build 2.4. Translated from Hinglish.",
    expected: "Valid OTP entered within expiry should authenticate the player.",
    actual: "Invalid code error displayed despite entering the matching SMS code.",
    steps: [
      { step: "Request an OTP on the login screen.", isSuggested: true },
      { step: "Enter the received OTP and tap Verify.", isSuggested: false }
    ],
    scenarios: ["Check clock skew tolerance and duplicate OTP invalidation on auth service."],
    missing: ["Time elapsed before entering OTP", "Carrier/region"]
  }),
  novaReport({
    id: "PN-2029",
    createdAt: "2026-12-23T11:20:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.4",
    source: "Steam Review",
    category: "Login & Auth",
    detectedLanguage: "English",
    severity: "Minor",
    severityReasoning: "Manual sign-in still works; steady baseline issue.",
    title: "Auto-login fails once after password reset on PC 2.4",
    feedback: "Reset my password on the website and the game client kept failing auto-login until I cleared cached credentials.",
    description: "Stale cached token caused auto-login failure immediately after web password reset on Build 2.4.",
    expected: "Client should prompt cleanly for the new password when a token is revoked.",
    actual: "Client repeatedly retried revoked credentials until cache was cleared.",
    steps: [
      { step: "Reset account password on web portal.", isSuggested: false },
      { step: "Launch game client with previously cached login.", isSuggested: false }
    ],
    scenarios: ["Ensure 401 revoked-token responses clear local credential cache and redirect to login screen."],
    missing: ["Exact error message shown"]
  }),
  novaReport({
    id: "PN-2030",
    createdAt: "2026-12-25T20:00:00.000Z",
    platform: "Mobile (iOS)",
    buildVersion: "2.4",
    source: "App Store Review",
    category: "Login & Auth",
    detectedLanguage: "English",
    severity: "Minor",
    severityReasoning: "Steady baseline auth friction unrelated to patch rewards.",
    title: "Password field hides paste option on iOS login screen",
    feedback: "Cannot paste my password from my password manager into the login box on iOS.",
    description: "Login password input disables paste/autofill from external password managers on iOS Build 2.4.",
    expected: "Standard iOS paste and password manager autofill should work.",
    actual: "Paste option does not appear on password input.",
    steps: [
      { step: "Tap the password input field on iOS login screen.", isSuggested: false },
      { step: "Attempt to paste from password manager.", isSuggested: false }
    ],
    scenarios: ["Verify native textContentType='password' and paste permissions on iOS login UI."],
    missing: ["Password manager app name"]
  }),

  // ---- MULTIPLAYER SYNC: Build 2.3 (2) vs Build 2.4 (3) ----
  novaReport({
    id: "PN-2031",
    createdAt: "2026-12-13T18:00:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.3",
    source: "Reddit",
    category: "Multiplayer Sync",
    detectedLanguage: "English",
    severity: "Minor",
    severityReasoning: "Intermittent rubber-banding on elevated ping.",
    title: "Minor rubber-banding during crowded team fights",
    feedback: "Notice slight rubber-banding when 8+ players use abilities in the same zone even at 55ms ping.",
    description: "Short position snapbacks occur during dense multiplayer skirmishes on PC Build 2.3.",
    expected: "Position reconciliation should stay smooth at 55 ms ping.",
    actual: "Noticeable rubber-banding during high-ability density fights.",
    steps: [
      { step: "Engage in an 8+ player fight with simultaneous abilities.", isSuggested: false },
      { step: "Monitor player position corrections.", isSuggested: true }
    ],
    scenarios: ["Profile server tick time during dense ability broadcasts."],
    missing: ["Server region"]
  }),
  novaReport({
    id: "PN-2032",
    createdAt: "2026-12-17T21:10:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.3",
    source: "Discord",
    category: "Multiplayer Sync",
    detectedLanguage: "Hinglish",
    severity: "Minor",
    severityReasoning: "Isolated hit-reg complaint on fluctuating cellular ping.",
    title: "Shots occasionally fail to register during ping spikes",
    feedback: "Jab ping 140ms paar karta hai to shots enemy pe lagte dikhte hain par damage register nahi hota.",
    description: "Client displays hit feedback without server-confirmed damage during latency spikes above 140 ms. Translated from Hinglish.",
    expected: "Lag compensation should reconcile hits accurately or avoid false hit markers.",
    actual: "Visual hit feedback occurs without health deduction.",
    steps: [
      { step: "Play multiplayer match with >140 ms ping.", isSuggested: false },
      { step: "Fire at a moving target.", isSuggested: true }
    ],
    scenarios: ["Review hit validation rollback window under 140–200 ms simulated RTT."],
    missing: ["Weapon used", "Connection type"]
  }),
  novaReport({
    id: "PN-2033",
    createdAt: "2026-12-21T21:30:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.4",
    source: "Discord",
    category: "Multiplayer Sync",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Party desync splits squad members into different matches.",
    title: "Squad mates placed into separate matches after matchmaking",
    feedback: "Twice tonight our 3-stack queued together and only two of us got pulled into the match while the third stayed in lobby.",
    description: "Party matchmaking desynchronized a 3-player squad on Build 2.4, leaving one member behind in lobby.",
    expected: "All squad members should load into the same match instance or requeue atomically.",
    actual: "Two members entered match while third stayed stuck in lobby.",
    steps: [
      { step: "Form a 3-player squad and queue for matchmaking on Build 2.4.", isSuggested: false },
      { step: "Observe partial lobby pull when match found.", isSuggested: false }
    ],
    scenarios: ["Test matchmaking ticket reservation rollback when one party member times out."],
    missing: ["Server region and whether all members were on 2.4"]
  }),
  novaReport({
    id: "PN-2034",
    createdAt: "2026-12-24T09:15:00.000Z",
    platform: "PlayStation 5",
    buildVersion: "2.4",
    source: "Reddit",
    category: "Multiplayer Sync",
    detectedLanguage: "English",
    severity: "Minor",
    severityReasoning: "Intermittent enemy teleportation reported during evening peak.",
    title: "Enemy players briefly desync/teleport on EU servers",
    feedback: "Around 8 PM UTC enemies stutter and teleport a few feet on EU servers even though my ping counter shows 42ms.",
    description: "PS5 player sees enemy position snapping on EU servers during peak hours despite low reported ping.",
    expected: "Smooth interpolated enemy movement at 42 ms ping.",
    actual: "Enemies stutter/teleport short distances.",
    steps: [
      { step: "Join EU server match around 20:00 UTC on PS5 Build 2.4.", isSuggested: false },
      { step: "Observe enemy movement interpolation.", isSuggested: true }
    ],
    scenarios: ["Compare EU server tick rate and packet loss metrics at peak traffic."],
    missing: ["Wi-Fi vs Ethernet"]
  }),
  novaReport({
    id: "PN-2035",
    createdAt: "2026-12-26T12:45:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "In-Game Feedback",
    category: "Multiplayer Sync",
    detectedLanguage: "Hinglish",
    severity: "Major",
    severityReasoning: "Voice chat & lobby sync drop impacts squad coordination.",
    title: "Voice chat desyncs and teammates stop hearing each other",
    feedback: "Match ke beech mein squad voice chat achanak disconnect ho jaata hai aur lobby wapas aane pe bhi ping 999 dikhata hai.",
    description: "Mid-match voice chat drop accompanied by a 999 ms ping spike when returning to lobby on Android Build 2.4. Translated from Hinglish.",
    expected: "Voice chat and ping reporting should remain accurate throughout match and lobby return.",
    actual: "Voice chat drops mid-match and lobby displays 999 ping.",
    steps: [
      { step: "Join squad match with voice chat enabled on Android 2.4.", isSuggested: false },
      { step: "Return to lobby after voice disconnect.", isSuggested: false }
    ],
    scenarios: ["Check WebRTC/voice token renewal and ping display fallback on reconnect."],
    missing: ["Network carrier", "Device model"]
  }),

  // ---- PROGRESSION LOSS: Build 2.3 (1) vs Build 2.4 (2) ----
  novaReport({
    id: "PN-2036",
    createdAt: "2026-12-15T09:10:00.000Z",
    platform: "Xbox Series X|S",
    buildVersion: "2.3",
    source: "Support Ticket",
    category: "Progression Loss",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Lost daily quest progress requires replaying objectives.",
    title: "Daily quest kill counter reset from 8/10 to 0/10",
    feedback: "Had 8 out of 10 eliminations on my daily quest, exited the game, came back and it reset to 0.",
    description: "Daily quest progress reset from 8/10 back to 0/10 upon relaunching on Build 2.3.",
    expected: "Quest progress should save persistently across sessions.",
    actual: "Quest counter reset to 0.",
    steps: [
      { step: "Reach 8/10 progress on a daily quest.", isSuggested: false },
      { step: "Exit and relaunch the game.", isSuggested: false }
    ],
    scenarios: ["Check daily reset UTC boundary handling vs session exit save."],
    missing: ["Whether daily reset timer occurred while offline"]
  }),
  novaReport({
    id: "PN-2037",
    createdAt: "2026-12-22T14:00:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.4",
    source: "Steam Review",
    category: "Progression Loss",
    detectedLanguage: "English",
    severity: "Major",
    severityReasoning: "Player reports match XP and level progress not saved.",
    title: "Account XP and level progress rolled back after match",
    feedback: "Hit Level 18 after a great match, saw the level-up banner, then next login I was back at Level 17 with zero XP saved from that match.",
    description: "Player states Level 18 progression rolled back to Level 17 upon subsequent login on Build 2.4.",
    expected: "Earned match XP and level-up milestone should persist across logins.",
    actual: "Account reverted to Level 17.",
    steps: [
      { step: "Complete a match that triggers a level-up on PC Build 2.4.", isSuggested: false },
      { step: "Log out and back in.", isSuggested: false }
    ],
    scenarios: ["Investigate whether XP persistence shares the same post-match save failure as Build 2.4 reward claims."],
    missing: ["Match ID and UTC timestamp"]
  }),
  novaReport({
    id: "PN-2038",
    createdAt: "2026-12-25T08:15:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "Discord",
    category: "Progression Loss",
    detectedLanguage: "Hinglish",
    severity: "Major",
    severityReasoning: "Loss of unlocked progression items reduces player trust.",
    title: "Unlocked weapon attachment reverted to locked after update",
    feedback: "Mera progress save nahi hua! Naya scope unlock kiya tha match ke baad, game reopen kiya to dubara locked dikha raha hai.",
    description: "Unlocked weapon scope reverted to locked status after relaunching the game on Build 2.4. Translated from Hinglish.",
    expected: "Unlocked attachments should remain permanently unlocked in loadout.",
    actual: "Attachment reverted to locked state after game reopen.",
    steps: [
      { step: "Unlock a weapon attachment after a match on Android 2.4.", isSuggested: false },
      { step: "Close and reopen the game.", isSuggested: false }
    ],
    scenarios: ["Check loadout unlock persistence endpoint on Build 2.4."],
    missing: ["Specific weapon and scope name"]
  }),

  // ---- PERFORMANCE: Build 2.3 (1) vs Build 2.4 (2) ----
  novaReport({
    id: "PN-2039",
    createdAt: "2026-12-16T20:40:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.3",
    source: "In-Game Feedback",
    category: "Performance",
    detectedLanguage: "English",
    severity: "Minor",
    severityReasoning: "Expected thermal throttling risk on extended sessions.",
    title: "Frame drops after 30 minutes of continuous play on mid-range Android",
    feedback: "FPS drops from 60 down to around 30 after playing for half an hour and the phone gets pretty warm.",
    description: "Sustained session FPS degradation reported on mid-range Android hardware on Build 2.3.",
    expected: "Stable frame pacing during 30+ minute sessions.",
    actual: "FPS drops roughly in half with noticeable heating.",
    steps: [
      { step: "Play continuously for 30 minutes on Android Build 2.3.", isSuggested: false },
      { step: "Observe FPS counter and device temperature.", isSuggested: true }
    ],
    scenarios: ["Run thermal/frame-time profiling across mid-range SoCs."],
    missing: ["Device model and graphics preset"]
  }),
  novaReport({
    id: "PN-2040",
    createdAt: "2026-12-23T19:30:00.000Z",
    platform: "PC (Windows)",
    buildVersion: "2.4",
    source: "Steam Review",
    category: "Performance",
    detectedLanguage: "English",
    severity: "Minor",
    severityReasoning: "Menu stutter reported post-2.4 without crash.",
    title: "Micro-stutters when switching tabs in the main menu on 2.4",
    feedback: "Since 2.4 switching between Store, Loadout, and Rewards tabs causes a noticeable stutter every time.",
    description: "PC player notices micro-stutters when switching top navigation tabs in the main menu on Build 2.4.",
    expected: "Menu tab transitions should render smoothly at target FPS.",
    actual: "Brief stutter occurs on every tab switch.",
    steps: [
      { step: "Switch repeatedly between Store, Loadout, and Rewards tabs on PC Build 2.4.", isSuggested: false }
    ],
    scenarios: ["Profile UI texture preloading and garbage collection spikes during menu switches."],
    missing: ["GPU/CPU specs"]
  }),
  novaReport({
    id: "PN-2041",
    createdAt: "2026-12-26T10:12:00.000Z",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "App Store Review",
    category: "Performance",
    detectedLanguage: "Hinglish",
    severity: "Minor",
    severityReasoning: "Moderate framerate degradation reported on Android.",
    title: "FPS drops heavily during smoke grenade effects",
    feedback: "Smoke grenade fatte hi FPS seedha 20 pe gir jaata hai Android phone mein.",
    description: "Severe FPS drop to ~20 when smoke grenade VFX trigger on Android Build 2.4. Translated from Hinglish.",
    expected: "Smoke VFX should stay within target frame budget on supported mobile devices.",
    actual: "FPS drops down to ~20 during smoke particles.",
    steps: [
      { step: "Throw or stand near a smoke grenade on Android Build 2.4.", isSuggested: false }
    ],
    scenarios: ["Check particle overdraw cost for updated Build 2.4 smoke shader."],
    missing: ["Device model and graphics quality setting"]
  }),

  // ---- INCOMPLETE / UNRELATED / VAGUE (2 reports — tests honest separation & missing fields!) ----
  novaReport({
    id: "PN-2042",
    createdAt: "2026-12-24T22:10:00.000Z",
    platform: "",
    buildVersion: "",
    source: "Discord",
    category: "Audio",
    detectedLanguage: "English",
    severity: "Unknown",
    severityReasoning: "Feedback lacks detail on platform, build, audio device, and exact symptom.",
    title: "Vague audio glitch report without reproduction details",
    feedback: "Sound feels weirdly muffled sometimes.",
    description: "Incomplete report describing intermittently muffled game audio with no platform, build, or trigger information.",
    expected: "Game audio should remain clear and balanced.",
    actual: "Audio occasionally sounds muffled according to player.",
    steps: [
      { step: "Play the game and monitor audio output for muffling.", isSuggested: true }
    ],
    scenarios: ["Follow up with reporter for platform, build, headset model, and exact scene."],
    missing: ["Platform", "Game build", "Audio output device (speakers/headphones/Bluetooth)", "When muffling happens"]
  }),
  novaReport({
    id: "PN-2043",
    createdAt: "2026-12-27T08:05:00.000Z",
    platform: "",
    buildVersion: "",
    source: "In-Game Feedback",
    category: "Other / Unclassified",
    detectedLanguage: "Hinglish",
    severity: "Unknown",
    severityReasoning: "Insufficient detail to categorize impact or assign severity.",
    title: "General unspecific complaint after update",
    feedback: "Update ke baad kuch ajeeb lag raha hai, pehle better tha.",
    description: "Incomplete Hinglish feedback stating the game feels off after an update without specifying any reproducible defect. Translated from Hinglish.",
    expected: "Update should maintain smooth, predictable gameplay quality.",
    actual: "Unspecified dissatisfaction reported after update.",
    steps: [
      { step: "Request specific examples (visuals, controls, balance, or performance) from the player.", isSuggested: true }
    ],
    scenarios: ["Do not force into technical clusters until concrete symptoms are reported."],
    missing: ["Platform", "Build version", "Specific symptom or feature affected"]
  })
];

export const allSeedSampleReports = [...projectNovaSampleReports, ...legacySampleReports];
