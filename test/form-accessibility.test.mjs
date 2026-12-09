import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { profilePage } from "../src/account.mjs";

const online = readFileSync(new URL("../online/client.mjs", import.meta.url), "utf8");
const offline = readFileSync(new URL("../src/app.mjs", import.meta.url), "utf8");
const onlineBuild = readFileSync(new URL("../online/build.mjs", import.meta.url), "utf8");
const sharedRender = readFileSync(new URL("../src/render.mjs", import.meta.url), "utf8");

test("online successful registration exposes one focusable named result", () => {
  assert.match(online, /function successRegion\(title,message,linkText=""\)/);
  assert.match(online, /region\.tabIndex=-1;region\.setAttribute\("role","region"\)/);
  assert.match(online, /region\.setAttribute\("aria-labelledby",id\+"-title"\)/);
  assert.match(online, /f\.replaceChildren\(result\);focusElement\(result\)/);
  assert.doesNotMatch(online, /form-success" role="status"/);
});

test("practice application success focuses a persistent result after closing its dialog", () => {
  assert.match(online, /Practice application received\./);
  assert.match(online, /dialogOpener=null;\$\("#dialog"\)\.close\(\)/);
  assert.match(online, /if\(applicationResult\)focusElement\(applicationResult\);else toast\("Received by the editorial team\."\)/);
  assert.match(online, /Your practice submission was received by the AppliKado editorial team\. It was not sent to the opportunity organizer\./);
});

test("online failure path keeps the visible error toast as the only filled assertive announcement", () => {
  const catchBlock = online.match(/catch\(error\)\{const message=authError\(error\);([\s\S]*?)\}\r?\n finally/);
  assert.ok(catchBlock, "online request error handler exists");
  assert.match(catchBlock[0], /toast\(message,"error"\)/);
  assert.doesNotMatch(catchBlock[0], /\$\("#warning"\)\.textContent=message/);
  const dialogFailure = catchBlock[0].match(/if\(\$\("#dialog"\)\.open\)\{([\s\S]*?)\}else if/);
  assert.ok(dialogFailure, "dialog failures use their own announcement region");
  assert.equal((dialogFailure[1].match(/setAttribute\("role","alert"\)/g) || []).length, 1);
  assert.doesNotMatch(dialogFailure[1], /warning|toast/);
  assert.match(online, /\$\("#dialog \[role=alert\]"\)\?\.remove\(\)/);
  assert.match(sharedRender, /<div id="warning" role="alert"><\/div>/);
  assert.match(sharedRender, /<div id="toast" role="status"><\/div>/);
  assert.match(onlineBuild, /id="warning" role="alert"/);
  assert.match(onlineBuild, /id="toast" role="status"/);
});

test("important dialogs associate existing descriptions and focus data-entry fields", () => {
  assert.match(offline, /dialog\.removeAttribute\("aria-describedby"\)/);
  assert.match(offline, /if \(description\) dialog\.setAttribute\("aria-describedby", descriptionId\)/);
  assert.match(offline, /"#apply textarea\[name=message\]"/);
  assert.match(online, /d\.removeAttribute\("aria-describedby"\)/);
  assert.match(online, /descriptionIds\.filter\(id=>\[\.\.\.d\.querySelectorAll\("\[id\]"\)\]\.some\(element=>element\.id===id\)\)/);
  assert.match(online, /descriptionIds:\["dialog-description"\],focusSelector:"#apply textarea"/);
  assert.match(online, /descriptionIds:\["dialog-description","dialog-alternative"\]/);
  assert.match(online, /focusSelector:"#report textarea"/);
  assert.match(sharedRender, /<dialog id="dialog" aria-labelledby="dialog-title"><\/dialog>/);
});

test("password sign-in validation is connected to its field and clears when corrected", () => {
  assert.match(online, /id="auth-password"[^>]*aria-describedby="password-error"/);
  assert.match(online, /id="password-error" hidden/);
  assert.match(online, /input\.setAttribute\("aria-invalid","true"\)/);
  assert.match(online, /input\.removeAttribute\("aria-invalid"\)/);
  assert.match(online, /function passwordTooShort\(input\)/);
  assert.match(online, /passwordTooShort\(input\)/);
  assert.match(online, /clearPasswordError\(password\)/);
  assert.match(online, /focusElement\(control\)/);
});

test("profile photo wording separates an optional profile photo from required upload input", () => {
  const base = {
    users: new Map([["member", { id: "member", name: "Casey", role: "student", interests: [] }]]),
    session: "member",
    page: "profile",
    online: true,
  };
  const onlineProfile = profilePage(base);
  const offlineProfile = profilePage({ ...base, online: false });
  assert.match(onlineProfile, /Profile photo \(optional for your profile\)/);
  assert.match(onlineProfile, /name="avatar"[^>]*required aria-describedby="avatar-help"/);
  assert.match(onlineProfile, /id="avatar-help">Choose an image to upload\. A photo is optional for your profile, but required to submit this form\. Your photo is stored privately and displayed with a link that expires after one hour\./);
  assert.doesNotMatch(offlineProfile, /Profile photos are stored in a private bucket/);
  assert.match(onlineProfile, /data-export-account/);
  assert.match(onlineProfile, /data-delete-account/);
  assert.doesNotMatch(offlineProfile, /data-(?:export|delete)-account/);
  assert.match(online, /accountDeletionForm\(\),\{descriptionIds:\["dialog-description"\]\}/);
});
