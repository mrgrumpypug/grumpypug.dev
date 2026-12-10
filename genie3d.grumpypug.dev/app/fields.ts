export const questions = [
  { key: "role", label: "What do you do?", options: ["3D artist or designer", "Game developer", "Engineer or product designer", "Researcher or educator", "Student", "Hobbyist or maker", "Something else"] },
  { key: "source", label: "Where did you hear about Genie3D?", options: ["grumpypug.dev", "GitHub", "Social media", "A friend or colleague", "An online community", "Search", "Somewhere else"] },
  { key: "useCase", label: "What would you use Genie3D for?", options: ["Game assets", "Concept art or visualisation", "Prototyping or 3D printing", "Research or education", "Personal projects", "Something else"] },
  { key: "collaboration", label: "Would you like to help with development?", options: ["Yes, I’d like to contribute", "I’d like to test builds and give feedback", "Maybe, tell me more", "I’m just interested in using the app"] }
] as const;
