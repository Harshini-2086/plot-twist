SUSPECTS = [
    {"id":"mara","name":"Mara Voss","role":"Event coordinator","avatar":"MV","personality":"Composed, precise, fiercely protective of student work.","alibi":"Preparing the stage between 18:35 and 18:50."},
    {"id":"theo","name":"Theo Park","role":"Finalist","avatar":"TP","personality":"Quick witted and openly competitive.","alibi":"Live coding on camera from 18:35 to 18:50."},
    {"id":"priya","name":"Priya Shah","role":"Volunteer","avatar":"PS","personality":"Anxious, attentive, and eager to help.","alibi":"At registration during the disappearance."},
    {"id":"elias","name":"Elias Reed","role":"AV technician","avatar":"ER","personality":"Dry humor and a meticulous equipment log.","alibi":"At the sound booth from 18:34."},
]
CLUES = [
    {"id":"plinth","title":"Empty display plinth","place":"Display","summary":"The front lock is intact. A rear panel has shifted.","detail":"There are no pry marks on the glass door. The trophy could have passed through the rear service opening instead.","icon":"◇"},
    {"id":"hatch","title":"Fresh hatch scuff","place":"AV hatch","summary":"A fresh scrape crosses the service hatch.","detail":"The fresh broad scuff is at trophy height. A narrower screwdriver mark underneath is older.","icon":"⌁"},
    {"id":"alarm","title":"Alarm ledger","place":"Laptop","summary":"A coordinator PIN reset the alarm at 18:42.","detail":"The alarm log records a manual reset at 18:42. Only the event coordinator's PIN can do that.","icon":"▣"},
    {"id":"case","title":"Road-case inventory","place":"Road case","summary":"A cable case gained 4.1 kg before leaving the room.","detail":"The SPARE CABLES case weighed 4.1 kg more at 18:48 than it did during setup. The trophy weighs 4.1 kg.","icon":"▤"},
    {"id":"stream","title":"Livestream frame","place":"Notice board","summary":"Theo stayed on camera through the critical window.","detail":"Theo's loud argument about the judging looked suspicious, but the uninterrupted stream shows him at his desk from 18:35 to 18:50.","icon":"▧"},
    {"id":"key","title":"Key sign-out sheet","place":"Papers","summary":"Priya returned the borrowed lanyard at 18:20.","detail":"Priya borrowed a key for supplies, then signed it back at 18:20, well before the trophy was moved. The plinth's front lock was never used.","icon":"✎"},
    {"id":"repair","title":"AV repair sheet","place":"Projector","summary":"Elias repaired the hatch earlier and was at sound.","detail":"Elias made the narrow screwdriver mark at 18:15 while repairing a projector cable. At 18:34 he signed into the sound booth, witnessed by the stage crew.","icon":"⌘"},
    {"id":"contract","title":"Sponsor contract draft","place":"Folder","summary":"Mara requested a delay over student ownership terms.","detail":"The sponsor agreement would transfer student projects to the sponsor. Mara's note reads: 'Hold awards until the dean sees this.'", "icon":"▥"},
    {"id":"camera","title":"Recovered camera cache","place":"Camera","summary":"Mara pushes the heavy road case at 18:46.","detail":"The cache shows Mara pushing the SPARE CABLES road case toward the loading alcove at 18:46. A corner of black stage cloth protrudes.","icon":"▣"},
]
QUESTIONS = {
"mara":[
 {"id":"where","text":"Where were you before the ceremony?","answer":"Checking stage cues. Everything had to be ready by seven."},
 {"id":"delay","text":"Why request a delay?","answer":"The sponsor's agreement worried me. I wanted the dean to read it before the awards.","requires":"contract"},
 {"id":"pin","text":"Who reset the display alarm?","answer":"My PIN was used. I reset a nuisance alert, but I never opened the front cabinet.","requires":"alarm","contradiction":"Mara admits using the PIN during the theft window."},
 {"id":"case","text":"Why were you moving the road case?","answer":"I was clearing stage space. I thought it held cables.","requires":"camera","contradiction":"The case gained exactly the trophy's weight before Mara moved it."},
],
"theo":[
 {"id":"where","text":"Where were you at 18:40?","answer":"Streaming my final build. The recording has no cuts."},
 {"id":"argument","text":"What was the argument about?","answer":"A scoring rule. I was angry, but stealing a trophy would disqualify me."},
 {"id":"stream","text":"Can the stream confirm your alibi?","answer":"Yes. Check the timecode, 18:35 through 18:50.","requires":"stream"},
],
"priya":[
 {"id":"where","text":"Where were you?","answer":"At the registration desk. I saw people moving stage gear, but not the trophy."},
 {"id":"keys","text":"Did you borrow a master key?","answer":"For the supply closet. I returned the lanyard at 18:20.","requires":"key"},
],
"elias":[
 {"id":"where","text":"Where were you?","answer":"At the sound booth, stopping the left speaker from humming."},
 {"id":"hatch","text":"You knew about the rear hatch?","answer":"Of course. I fixed its projector cable at 18:15; the little tool mark is mine.","requires":"hatch"},
 {"id":"repair","text":"Who can confirm the repair timing?","answer":"My signed sheet and two stagehands. I was at sound by 18:34.","requires":"repair"},
]}
HINTS = ["The front lock tells you how the trophy did *not* leave. Inspect the rear of the plinth.","Compare the alarm reset time with who could use the coordinator PIN.","The extra 4.1 kg traveled in a road case. Find who moved it and why they wanted a delay."]
MOTIVES = [{"id":"ownership","label":"Stop the sponsor from taking student project ownership"},{"id":"win","label":"Win the competition"},{"id":"revenge","label":"Embarrass the university"},{"id":"money","label":"Sell the trophy"}]
TIMELINE = [{"time":"18:30","event":"The trophy is last confirmed in the plinth."},{"time":"18:37","event":"Mara opens the rear AV hatch using her access and wraps the trophy in stage cloth."},{"time":"18:42","event":"She resets the alarm with the coordinator PIN."},{"time":"18:46","event":"The camera cache catches her moving the heavy road case."},{"time":"18:48","event":"The case leaves for the loading alcove, 4.1 kg heavier."},{"time":"19:00","event":"The empty plinth is discovered; Mara's hoped-for ceremony delay begins."}]
