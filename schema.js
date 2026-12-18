/* Single source of truth for the form and the PDF.
   field = [key, label, type]  type: t (text, default) | a (multi-line) | d (date) */
window.SECTIONS = [
  { n: 1, title: "Basic Information", icon: "person", photo: true, fields: [
    ["fullName", "Full Name"], ["alias", "Alias / Nickname"], ["dob", "Date of Birth", "d"], ["gender", "Gender"],
    ["nationality", "Nationality"], ["location", "Location"], ["occupation", "Occupation"], ["education", "Education"] ] },
  { n: 2, title: "Contact Information", icon: "mail", fields: [
    ["emails", "Email Addresses", "a"], ["phones", "Phone Numbers", "a"], ["addresses", "Known Addresses", "a"] ] },
  { n: 3, title: "Social Media Presence", icon: "share", layout: "grid2", fields: [
    ["xTwitter", "X / Twitter"], ["youtube", "YouTube"], ["instagram", "Instagram"], ["telegram", "Telegram"],
    ["linkedin", "LinkedIn"], ["otherPlatforms", "Other Platforms"], ["facebook", "Facebook"] ] },
  { n: 4, title: "Professional & Academic", icon: "briefcase", fields: [
    ["workExperience", "Work Experience", "a"], ["currentEmployer", "Current Employer"], ["previousEmployers", "Previous Employers", "a"],
    ["skills", "Skills & Expertise", "a"], ["educationHistory", "Education History", "a"], ["certifications", "Certifications", "a"] ] },
  { n: 5, title: "Connections & Relationships", icon: "group", fields: [
    ["friends", "Friends / Known Contacts", "a"], ["familyMembers", "Family Members", "a"], ["colleagues", "Colleagues", "a"],
    ["proNetwork", "Professional Network", "a"], ["associations", "Known Associations", "a"] ] },
  { n: 6, title: "Digital Footprint", icon: "laptop", fields: [
    ["websites", "Websites & Blogs", "a"], ["onlineActivity", "Online Activity", "a"], ["contributions", "Public Contributions", "a"],
    ["github", "GitHub / Developer Profiles", "a"], ["forums", "Forums & Communities", "a"], ["mentions", "Publicly Available Mentions", "a"] ] },
  { n: 7, title: "Geolocation & Activity", icon: "pin", fields: [
    ["knownLocations", "Known Locations", "a"], ["documentedLocations", "Publicly Documented Locations", "a"],
    ["activityPatterns", "General Activity Patterns", "a"] ] },
  { n: 8, title: "Interests & Hobbies", icon: "star", fields: [
    ["interests", "Personal Interests", "a"], ["hobbies", "Hobbies", "a"], ["topics", "Favorite Topics", "a"],
    ["lifestyle", "Lifestyle", "a"], ["languages", "Languages"], ["preferences", "Publicly Shared Preferences", "a"] ] },
  { n: 9, title: "Additional Information", icon: "info", fields: [
    ["devices", "Known Devices (publicly disclosed)", "a"], ["relevant", "Relevant Information", "a"],
    ["notable", "Notable Public Activities", "a"], ["notes", "Additional Notes", "a"] ] },
  { n: 10, title: "Social Graph / Network Analysis", icon: "hub", layout: "graph", fields: [
    ["gFriends", "Friends", "t", "Comma-separated names"], ["gFamily", "Family", "t", "Comma-separated names"],
    ["gColleagues", "Colleagues", "t", "Comma-separated names"], ["gProfessional", "Professional Contacts", "t", "Comma-separated names"] ] },
  { n: 11, title: "Analysis Summary", icon: "chart", fields: [
    ["keyFindings", "Key Findings", "a"], ["verified", "Verified Information", "a"], ["unverified", "Unverified Information", "a"],
    ["observations", "Observations", "a"], ["recommendations", "Recommendations", "a"] ] },
  { n: 12, title: "Risk & Confidence Assessment", icon: "shield", layout: "risk", fields: [
    ["confidence", "Information Confidence Level"], ["reliability", "Source Reliability"], ["verification", "Verification Status"] ] }
];
window.ICONS = {
  person: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
  mail: "M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z",
  share: "M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z",
  briefcase: "M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z",
  group: "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z",
  laptop: "M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z",
  pin: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z",
  star: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  info: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z",
  hub: "M12 9a3 3 0 100 6 3 3 0 000-6zM5 4a2 2 0 100 4 2 2 0 000-4zm14 0a2 2 0 100 4 2 2 0 000-4zM5 16a2 2 0 100 4 2 2 0 000-4zm14 0a2 2 0 100 4 2 2 0 000-4z",
  chart: "M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z",
  shield: "M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"
};
