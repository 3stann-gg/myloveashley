// ─────────────────────────────────────────────────────────────────────
//  CONTENT TEMPLATE  (generic sample — safe to keep in Git)
//
//  Ang totoong, personal na kopya ay nasa:
//      photos-private/content.js      ← i-edit mo ’yon, hindi ’to.
//
//  Kung wala pang photos-private/content.js, ginagawa ito ng
//  `npm run preview` mula sa template na ’to.
//
//  Paano mag-edit: palitan lang ang text sa loob ng "quotes" o `backticks`.
//  Huwag galawin ang mga pangalan sa kaliwa ng colon (:).
// ─────────────────────────────────────────────────────────────────────

export default {
  // Lumalabas sa browser tab
  pageTitle: "A little Christmas ♡",

  // ── Scene 1: snow globe ──
  globe: {
    title: "For you ♡",
    hint: "Psst… gisingin mo ’ko.",
    wake: "Uy, andito ka na pala!",
    secondTap: "Gising na ’ko. Kiss muna? ♡",
    enter: "Let’s go ♡",
    globeLabel: "Snow globe with a sleeping bear",
  },

  // ── Scene 2: Christmas tree ──
  tree: {
    line: "Ang cute ng pictures natin ♡",
    hint: "Tap ka ng picture ♡",
    openGift: "Open gift ♡",
    morePictures: "More pictures",
    parolLabel: "Parol",
    parolWish: "May wish ako. Secret muna! ♡",
    giftLabel: "Red gift",
    defaultCaption: "♡",
    defaultNote: "Favorite ko ’to.",
    // Sinasabi ni Santa (lumilipad sa langit) at ng snowman kapag pinindot.
    // Isa-isa, paikot-ikot. Pwedeng magdagdag o magbawas ng linya.
    santa: [
      "Ho ho ho! Merry Christmas! ♡",
      "Nasa nice list kayong dalawa! ♡",
      "May regalo ka sa ilalim ng tree! ♡",
    ],
    snowman: [
      "Brrr! Ang lamig… pero ang sweet n’yo ♡",
      "Hug muna? Promise, ’di ako matutunaw ♡",
      "Hehe, nakikiliti ako! ☃",
    ],
  },

  // ── Photo viewer ──
  viewer: {
    flip: "Flip ♡",
    flipBack: "Flip back",
    close: "Back to tree",
    previous: "Previous picture",
    next: "Next picture",
  },

  // ── Scene 3: gift + letter ──
  gift: {
    envelopeHint: "Open mo ’ko ♡",
    envelopeLabel: "Envelope with a red heart",
    showAll: "Show all",
    backToTree: "Back to tree",
  },

  // Ang sulat. Isang blank line = bagong paragraph.
  // Ang unang paragraph ay ginagawang malaking pagbati (greeting).
  letter: `Merry Christmas! ♡

Isulat dito ang unang paragraph ng sulat mo.

Isulat dito ang susunod na paragraph.

P.S. Isang maliit na P.S. dito. ♡`,

  afterLetter: "What is it? ♡",

  // ── Scene 4: the blank invitation frame ──
  invite: {
    front: "Next picture natin ’to.",
    // Caption sa frame pagkatapos ninyong mag-picture
    frontTaken: "Picture natin this Christmas ♡",
    back: "Picture tayo this Christmas?\nKahit ilang take pa, okay lang. ♡",
    button: "Let’s take a picture! ♡",
    label: "Blank picture frame",
  },

  // ── Photo booth (totoong camera; ang picture ay nasa phone/PC lang niya, hindi ina-upload) ──
  pose: {
    hint: "Tatlong picture tayo. Tabi ka sa’kin, tapos smile! ♡",
    starting: "Wait lang, binubuksan ko ’yung camera…",
    take: "Take photos ♡",
    nextPose: "Next pose! ♡",
    again: "Retake",
    save: "Save photo",
    toWish: "See my wish ♡",
    smile: "Ayan, ang cute natin! ♡",
    noCamera: "Ayaw bumukas ng camera dito. Pili ka na lang ng 3 pictures natin. ♡",
    chooseFile: "Choose photos",
    upload: "Upload photos",
    switchCam: "Switch camera",
    frames: "Frame design",
    // Nakasulat sa photo strip na mase-save
    stripTitle: "Christmas natin ♡",
    stripFooter: "Merry Christmas! ♡",
  },

  // ── Scene 5: the wish ──
  wish: {
    firstIfParol: "Remember ’yung wish ko sa parol?",
    firstIfNot: "Gusto mo malaman wish ko?",
    second: "Ikaw pa rin ang kasama ko every Christmas.",
    third: "Merry Christmas! ♡",
    backToPictures: "Back to pictures",
    replay: "Start over",
    bearsLabel: "Two bears side by side",
  },

  // ── Mga maliliit na label ──
  ui: {
    mute: "Mute music",
    unmute: "Play music",
    pictureLabel: "Picture",
  },
};
