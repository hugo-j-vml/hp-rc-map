// Prototype content taken from the brief and the v2 Figma wireframes.
// Text in [square brackets] is placeholder copy, as in Figma. Nothing here is approved for publishing yet.
window.RC_CONTENT = {
  regions: [
    // Horizon Power's four service areas, as on its "Service area" poster.
    { id: "kimberley", name: "Kimberley" },
    { id: "pilbara", name: "Pilbara" },
    { id: "gascoyne", name: "Gascoyne/Mid West" },
    { id: "goldfields", name: "Esperance/Goldfields" },
  ],

  // Regional Service Providers (RSPs) by region (client's list, Nov 2026; still to be confirmed with HP). Every community in a region
  // shows its region's provider.
  rsps: {
    kimberley: "krsp",
    pilbara: "mms",
    gascoyne: "mms",
    goldfields: "ngs",
  },
  rspList: [
    { id: "krsp", name: "Kimberley Regional Service Providers" },
    { id: "mms", name: "Meta Maya Services" },
    { id: "ngs", name: "Ngaanyatjarra Services" },
  ],


  // Traditional Owner groups and languages by community id, as lists of names, e.g. papulankutja: { owners: ["..."], languages: ["..."] }.
  // Placeholders show wherever a community has none. Real names are still to come.
  communityDetails: {},
  // How to say each community's name, respelled in syllables with the stressed one in capitals, as Australian media do. We don't
  // guess these: every community shows the placeholder (which spells "Phonetics placeholder" the same way) until HP supplies real ones.
  // Keyed by community id, e.g. { papulankutja: "[...]" }.
  phoneticPlaceholder: "[fuh-NET-iks PLAYSS-hohl-duh]",
  communityPhonetics: {},

  programs: [
    {
      id: "ami",
      name: "Smart meters (AMI)",
      shortName: "AMI",
      description: "New power meters that send live updates",
      icon: "meter",
      explainer: {
        title: "What is a smart meter?",
        body: "A new power meter that shows how much power you use in real time. It also helps us keep your power safe and reliable.",
        link: "About the smart meter program",
      },
    },
    {
      id: "regen",
      name: "Power generation (ReGen)",
      shortName: "ReGen",
      description: "New and replaced power stations, including sun, battery and engine systems",
      icon: "power-station",
      explainer: {
        title: "What is ReGen?",
        body: "[Plain-language explainer for the power generation program.]",
        link: "About the power generation program",
      },
    },
    {
      id: "cdnp",
      name: "Poles and wires (CDNP)",
      shortName: "CDNP",
      description: "Safer, more reliable poles, wires and network gear",
      icon: "power-lines",
      explainer: {
        title: "What is CDNP?",
        body: "[Plain-language explainer for the poles and wires program.]",
        link: "About the poles and wires program",
      },
    },
  ],

  // Type of work, from the brief's list of achievements. The first five show by default, as in Figma.
  workTypes: [
    { id: "power-stations", name: "Power stations", icon: "power-station" },
    { id: "smart-meters", name: "Smart meters", icon: "meter" },
    { id: "fuel-tanks", name: "Fuel tanks", icon: "fuel" },
    { id: "waste-tanks", name: "Waste tanks" },
    { id: "engines", name: "Engines" },
    { id: "transformers", name: "Transformers" },
    { id: "starlink", name: "Starlink internet", icon: "wifi" },
    { id: "pvc", name: "PVC replacement" },
    { id: "pole-testing", name: "Pole testing", icon: "power-lines" },
    { id: "earthing", name: "Earthing and protection studies", icon: "security" },
  ],

  statuses: [
    { id: "completed", name: "Completed" },
    { id: "in-progress", name: "In progress" },
    { id: "planned", name: "Planned" },
  ],

  // Sample works from the Figma profile screens. Real works data still to come from Horizon Power.
  works: [
    { community: "papulankutja", program: "regen", type: "power-stations", status: "in-progress", icon: "battery",
      title: "New hybrid power station: sun, battery and diesel back-up", when: "Underway [DATE]" },
    { community: "papulankutja", program: "regen", type: "fuel-tanks", status: "completed", icon: "fuel",
      title: "Fuel tank replacement", when: "Completed [DATE]" },
    { community: "papulankutja", program: "cdnp", type: "pole-testing", status: "in-progress", icon: "power-lines",
      title: "Pole testing and safety checks", when: "Underway [DATE]" },
    { community: "papulankutja", program: "ami", type: "smart-meters", status: "planned", icon: "meter",
      title: "New power meters that send live updates", when: "Planned [DATE]" },
    { community: "kiwirrkurra", program: "ami", type: "smart-meters", status: "completed", icon: "meter",
      title: "Smart meters for 57 homes, the clinic, school and store", when: "Completed [DATE]" },
  ],

  // Added to every community's works (client edit, Nov 2026). It has no program or type of work, so only the status
  // filter matches it. Its icon is the creative's ticked circle, as there's no works icon for a visit.
  firstVisit: { status: "completed", art: "images/design/milestone-completed.svg",
    title: "Initial visit and safety inspection", when: "Completed [DATE]" },

  // Placeholder works for communities with no sample works above: every profile shows something completed or planned.
  // Picked per community in worksFor() (app.js). Replace with real works data from Horizon Power.
  placeholderWorks: [
    { program: "regen", type: "fuel-tanks", status: "completed", icon: "fuel",
      title: "Fuel tank replacement", when: "Completed [DATE]" },
    { program: "ami", type: "smart-meters", status: "completed", icon: "meter",
      title: "Smart meters for homes and community buildings", when: "Completed [DATE]" },
    { program: "cdnp", type: "pole-testing", status: "completed", icon: "power-lines",
      title: "Pole testing and safety checks", when: "Completed [DATE]" },
    { program: "regen", type: "power-stations", status: "in-progress", icon: "battery",
      title: "Power station upgrade", when: "Underway [DATE]" },
    { program: "cdnp", type: "pole-testing", status: "planned", icon: "power-lines",
      title: "Pole replacement and network upgrades", when: "Planned [DATE]" },
    { program: "ami", type: "smart-meters", status: "planned", icon: "meter",
      title: "New power meters that send live updates", when: "Planned [DATE]" },
  ],

  // The five flagship stories from the brief. Order matches the story list in Figma.
  // The five flagship stories. Story text is lorem ipsum until HP supplies it (4 Dec 2026): the earlier copy, with figures and
  // dates, couldn't be traced to anything the client supplied. Headlines, summaries, photos and the article link are unverified.
  // Fields in [brackets] are placeholders.
  stories: [
    {
      community: "papulankutja",
      summary: "A new energy future for Papulankutja",
      image: "images/papulankutja.jpg",
      imageAlt: "A large group of community members, Horizon Power staff and partners gathered on red dirt at Papulankutja",
      title: "A new energy future for Papulankutja",
      body: [
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
        "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
      ],
      // HP news article that follows the story text. The link text is the article's own title, so it makes sense out of context.
      article: {
        title: "Renewable power secures energy future for Blackstone community",
        url: "https://remotecommunities.horizonpower.com.au/latest-news/preparing-for-summer2/",
      },
      video: "Video · Community visit · 2:30",
      quote: "“[Quote from a community member about what the change means for them, used with their permission.]”",
      quoteBy: "[Name], [role or relationship to community]",
      photos: 6,
      beforeAfter: ["Before · old power station", "After · new power station"],
    },
    {
      community: "kiwirrkurra",
      summary: "Smarter meters, easier access to power",
      image: "images/kiwirrkurra.jpg",
      imageAlt: "Horizon Power and service provider staff in hi-vis standing together on red dirt beside a termite mound at Kiwirrkurra",
      title: "Smarter meters, easier access to power",
      body: [
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
        "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
      ],
    },
    {
      community: "cockatoo-springs",
      otherNames: ["Ngunulum"],
      summary: "Cleaner energy with less reliance on diesel",
      image: "images/cockatoo-springs.jpg",
      imageAlt: "Four women talking outside a shed at Cockatoo Springs",
      title: "Cleaner energy with less reliance on diesel",
      body: [
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
        "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
      ],
    },
    {
      community: "chile-creek",
      summary: "Reducing diesel use through renewable energy",
      image: "images/chile-creek.jpg",
      imageAlt: "A community member and a Horizon Power staff member looking at an illustrated booklet together at Chile Creek",
      title: "Reducing diesel use through renewable energy",
      body: [
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
        "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
      ],
    },
    {
      community: "four-mile",
      summary: "Locally manufactured power for Four Mile",
      image: "images/four-mile.jpg",
      imageAlt: "Aerial view at sunrise of a road train and shipping containers beside a building at Four Mile",
      title: "Locally manufactured power for Four Mile",
      body: [
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
        "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
      ],
    },
  ],

  contact: {
    heading: "[Regional Service Provider name]",
    body: "Yarn with them about power faults, outages or the work happening in your community.",
    phone: "0000 0000",
    emergency: "In an emergency, call 000.",
  },
};
