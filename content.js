/* =====================================================================
   SETTINGS
   ---------------------------------------------------------------------
   Your photos, videos and notes go in the  media/  folder. The timeline
   is built from their names automatically (see README.md). This file
   only holds the site's wording and a few settings.
   ===================================================================== */

window.SITE = {
  title: "A Life Unfolding",
  subtitle: "influences · moments · things I made",

  // Opening screen. Leave video empty to use the generated blurry,
  // waving vegetation. To use your own, upload it and put e.g.
  //   video: "media/intro.mp4"
  // (it is blurred automatically; set blur to 0 if it already is).
  intro: {
    video: "",
    blur: 18,
    invite: "Step inside",
    hint: "Best viewed in landscape on a tablet or larger",
  },

  // Background music. Put the files in  media/music/  and name them here.
  // Leave a name empty (or both) and that music simply doesn't play.
  //   intro    - plays on the opening screen
  //   timeline - fades in when the visitor steps inside
  // Browsers don't allow sound until the visitor has clicked something, so the
  // music starts at their first click and there is a speaker button to turn it
  // off. While a film with sound is playing the music drops to duckTo, then
  // comes back up.
  music: {
    intro: "media/music/opening-calm-organ.wav",
    timeline: "media/music/timeline-ambient-waves.m4a",
    volume: 0.45,      // 0 to 1
    duckTo: 0.15,      // how far the music drops under a film, as a fraction of volume
    fadeSeconds: 2.5,  // how long it takes to fade between the two
  },

  // The menu at the top right, and the pages it opens. Each page is written
  // like the notes in media/: leave a blank line between paragraphs, use
  // [label](https://example.com) for a web link, [label](#1974 Boating
  // Accident) to jump to that entry on the timeline, and an email address
  // on its own for a mail link. Add or remove pages freely - the menu is
  // built from this list.
  menu: "Other Options",
  pages: [
    {
      title: "About",
      text:
        "A life laid out end to end: the influences that shaped it, the moments that turned it, and the things I made along the way.\n\n" +
        "Press play and let it carry you, or drag the timeline and wander. Every mark is a photograph, a film, a painting or a note.\n\n" +
        "Music: \"Cylinder Two\", from the album Cylinders, and \"The Dark Glow of the Mountains\", from the album of the same name, both by [Chris Zabriskie](https://chriszabriskie.com), licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).",
    },
    {
      title: "Students",
      text:
        "Much of the early work here is student work, and it is on the timeline for that reason. The studies and the exercises are part of the story, not separate from it.\n\n" +
        "If you are studying and want to know how a particular piece was made, or what it was for, please ask. Material to work from will be added here.",
    },
    {
      title: "Teachers",
      text:
        "If you teach drawing, painting or animation, the Creations lane follows one practice as it develops: life drawing, painting, printmaking, then stop motion and projection. Each note says what the work is made of and what it was for.\n\n" +
        "Lesson material and downloads will be added here. If there is something in particular you would find useful, please ask.",
    },
    {
      title: "Contact",
      // Shown as a form once contactForm.accessKey (below) is filled in; until
      // then the plain text below is shown instead (no email address is kept
      // on the page, so that spam robots cannot collect it).
      form: true,
      formText:
        "Write to me about the work, about teaching, or about anything on this timeline.\n\n" +
        "Please add a phone number or another way to reach you if you can, as it will get you a faster response. I use WhatsApp a lot, so if your number is on WhatsApp, please say so.",
      text:
        "Write to me about the work, about teaching, or about anything on this timeline.\n\n" +
        "The contact form is not available at the moment. Please try again a little later.",
    },
  ],

  // The Contact page's form is sent by Web3Forms (web3forms.com), which emails
  // it to the site owner, so no email address needs to appear on the page.
  // Paste the free access key from web3forms.com here to switch the form on.
  contactForm: {
    accessKey: "521655ab-4ed2-44b8-b1c0-7d81c81fa0ea",
    subjectPrefix: "A Life Unfolding Website Query: ",
  },

  // Which entry the timeline opens on when the visitor steps inside.
  // Earlier entries stay on the timeline, one step back from here.
  startAt: "1961",

  // An animation drawn behind an entry's text box, keyed by its date.
  backdrops: { "1961": "clouds" },

  travelSeconds: 2.2,        // auto-play: time spent gliding between entries
  galleryPhotoSeconds: 4,    // auto-play: time on each picture in a folder slideshow

  lanes: {
    life:      { label: "Life",       color: "#e8c77a" },
    influence: { label: "Influences", color: "#8fc3d9" },
    creation:  { label: "Creations",  color: "#e08a7a" },
  },

  // Optional: entries typed by hand, in addition to the media folder.
  // Handy for the built-in animations ("ripples" or "drift"), e.g.
  //   { date: "1983", lane: "creation", type: "animation", animation: "ripples",
  //     title: "First experiments", duration: 7 },
  entries: [
    {
      date: "1960", dateLabel: "Before 1961", lane: "life", type: "animation", animation: "clouds",
      title: "Where did we come from?", duration: 14,
      text: "Were we born with a soul already fully formed, and our body grew into it?\n\nDid we choose our parents? Or were our parents chosen for us?",
    },
  ],
};
