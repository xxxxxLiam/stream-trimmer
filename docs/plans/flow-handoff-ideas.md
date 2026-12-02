# Flow 6, handoff to CapCut, Final Cut and Premiere: ideas sorted (Design thread, brainstorm for Liam)

Weighting as Liam asked: mentors first, then the ICP. Cost: S small, M medium, N new surface. Groups: Core, Priority (on by default, quiet), Later, Never.
Sources: TG-nnnn = Tim Gabe note. Vault ids: Alex 2320 (do one thing so well), Vusi 4633 (the way to the customer matters, not only the product), Vusi 4966 (promise only what you hit). LD = flow-handoff-decisions.md. ICP = icp.md. CL = CLAUDE.md. Core-loop and first-run = their decision logs.
Honest limit: the vault has no lesson about fitting into a customer's tools or import/export. The mentor weight here is indirect (Vusi 4633, Alex 2320, Tim Gabe on defaults, status, failure and undo). Nothing is verified against real editors; every "editor can do X" is "to confirm per editor". Handoff exists on macOS only and cannot be exercised on Linux (CL).

## Step 1: First handoff and choosing the editor
| Idea | Group | Cost | Source |
|---|---|---|---|
| Ask once, skippable, at the first drag-out or Clip and open in editor; choice lives in settings | Core | S | LD; first-run; TG-0299, TG-0300 |
| Offer only editors found on this computer (greyed with "not found" for the others) | Core | S | TG-0296 (fewer choices); ICP editors equal |
| Skipping still lets that first drag-out happen, and the question returns only from the button, never as a nag | Priority | S | TG-0397, TG-0319 |
| Mac permission prompt (Clipr controlling another app) explained in one plain line before it appears, with a retry if the user said No; to confirm which editors need it | Priority | S | TG-0286, TG-0392 (error help); ICP not technical |
| Remember the editor per campaign (one client uses CapCut, another Final Cut) | Later | M | ICP several campaigns, editors a mix across users; no proof one user mixes editors |
| Per-editor presets (size, frame rate) as a settings page | Never | M | TG-0367; CL "set once belongs in settings"; the one 9:16 setting already covers it |

## Step 2: What the editor receives
| Idea | Group | Cost | Source |
|---|---|---|---|
| New project named with the clip's two-word name, clip placed in it | Core | M | LD; core-loop naming; whether each editor lets another app create a project is to confirm per editor |
| One export event, a collection or folder named after the source video holding all its projects | Core | M | LD (replaced campaign grouping); per editor mapping to confirm |
| Vertical 9:16 default, one setting to change | Core | S | LD; ICP Shorts, TikTok, Instagram, Facebook |
| Duplicate project name rule: reuse the video's collection, number repeats quietly ("Honest Version 2") the same as the file | Priority | S | core-loop naming; TG-0367 |
| Clip arrives untouched: plain constant-frame-rate MP4, no re-encode on handoff, so no relink or sync drift | Priority | M | flow-joined-ideas (plain MP4); Vusi 4633; frame and audio rate expectations to confirm per editor |
| Title and source link carried as a note or metadata where the editor shows one, so the clip can be traced to its video | Later | M | ICP clips are posted from other people's videos; whether any editor reads such a field is unverified |
| Chapter or seam markers written into the project | Later | M | joined-sections Later idea; unverified |
| Reframing, captions, a trim or a template inside the project | Never | N | ICP out of scope; Alex 2320 (stay narrow) |

## Step 3: When it cannot open or fails
| Idea | Group | Cost | Source |
|---|---|---|---|
| Say which editor was not found, keep the clip, Show in folder | Core | S | LD; TG-0286, TG-0392 |
| Small switch to another installed editor and retry, no trip to settings | Core | S | LD |
| Status line while sending ("Sending to Final Cut Pro"), a stop to wait and one retry if the editor is slow to start; editor open or closed handled the same way for the user | Priority | M | TG-0381; how an open editor accepts a new project is to confirm per editor |
| On Windows (no handoff yet): hide Open in editor, keep drag-out and Show in folder, say once "Open in editor is Mac only for now" instead of a dead button | Priority | S | ICP Windows about equal, both first-class; Vusi 4966; TG-0286 |
| Name clash with a project that already exists or file in use: never overwrite, number the new one, say so in a line | Priority | S | TG-0392; core-loop quiet numbers |
| Failed handoff leaves no half-made project behind, or says which one to delete | Later | M | TG-0286; depends on what each editor allows (to confirm) |
| Fall back to "open the file with the default app" when no chosen editor works | Never | S | LD: no default-app fallback chosen |

## Step 4: After the handoff
| Idea | Group | Cost | Source |
|---|---|---|---|
| In editor tag on the row and Open in editor again | Core | S | LD |
| One key for Clip and open in editor, the same key every time | Priority | S | TG-0319 (micro-friction); ICP quota per campaign, handoff is the last step of every clip |
| Warn before a rename or move would break the project's link to the file; rename updates the project name too only if the editor allows (to confirm) | Priority | M | core-loop naming (renaming changes file and project); TG-0380 (warn before costly mistakes) |
| Relink help: if the editor says the file is missing, one button to show where Clipr thinks it is | Later | M | unverified how each editor reports a missing file |
| Tag turns to "Not in editor" if the project is gone, instead of lying | Later | N | Vusi 4966; needs a way to check the editor, unverified |
| Undo of a handoff (delete the project from the editor) | Never | N | An app deleting inside the editor is risky and unverified; the editor has its own undo (TG-0392 covers Clipr's own 8-second undo of the Clip) |

## Step 5: Many clips and bulk
| Idea | Group | Cost | Source |
|---|---|---|---|
| One clip at a time stays the core; nothing batches by default | Core | S | LD |
| Send all clips of a source video into its collection, one button on the video, rarely used | Later | M | LD (bulk import and bank case); ICP under 15 clips a day |
| Send only the clips not yet In editor (skip tagged ones) when sending a set | Later | S | pairs with the tag; TG-0397 |
| Drag several rows out to the desktop or an editor with no handoff | Priority | S | first-run (drag-out); ICP editors a mix |
| Drag-out into an editor with no handoff, or to a folder the editor watches | Priority | S | first-run drag-out; covers CapCut or Premiere if their project step cannot be built |
| A "send to editor" queue with progress | Never | N | ICP volume small; LD low priority; TG-0296 |

## Core challenge
- **Biggest unverified dependency.** Core says "a new project, named, with the clip in it, inside a collection or folder, 9:16". Whether another app can make a project, a named bin or folder, and set 9:16 in each of Final Cut, Premiere and CapCut is not known to us, and CapCut may not allow it at all. Liam's own editor is Final Cut, so the Final Cut path is the one he can judge; the other two are to confirm. Do not draw them as equal until confirmed (Vusi 4966).
- **Possible downgrade, not removal.** If an editor cannot take a project, Core for that editor becomes: open the editor with the file, tag "In editor", name still equals the file. Plan the rungs now: project with collection, project without collection, file opened, drag-out only.
- **Move down: the collection or folder named after the source video.** It is a second thing to build on top of the project per editor (M). Keep it Core for Final Cut, where Liam asked for it; make it Priority for Premiere and CapCut until confirmed. Several of a video's clips are the common case (ICP quota per campaign), so it is worth it.
- **Move down: Open in editor again.** Keep the tag in Core; the button is Priority if reopening a past project turns out to be unreliable.
- **Missing from Core: the Windows state.** ICP says Mac and Windows are first-class. LD says handoff is Mac only. Today the Windows user gets a dead path. Add the honest fallback (Priority above) and tell Liam the gap is real.
- **Missing: the duplicate name rule.** One export event plus a project per clip means two clips named alike will meet. Add it before building.
- **Missing: file moved after handoff.** Renaming or moving the clip file after handoff may break the project. Needs a test per editor.
- **Check the 9:16 default.** It is placement, not reframing (LD). A landscape source in a vertical project will show black bars or a crop. Say what the user sees, so it is not a surprise (TG-0381). To confirm per editor.
- **Cannot verify here:** all editor behaviour, macOS permission prompts, whether Clipr is sandboxed, audio and frame rate handling. Say "not verified" in the board.
- **Needs Liam.** The editor is asked at the first drag-out; if the user skips, should Clip and open in editor ask again the next time? Recommended: yes, once more, then never.
