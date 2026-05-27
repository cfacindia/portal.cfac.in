module.exports = {
  // We only want it to build the English master file. AI will do the rest.
  locales: ['en'], 
  
  // Where should it save the file? (The folder you just created!)
  output: 'locales/$LOCALE.json', 
  
  // Where are your Next.js pages and components located?
  input: [
    'app/**/*.{js,jsx}'
  ],
  
  // Keep the JSON file neat and alphabetical
  sort: true,
  
  // If a key already exists, don't delete it, just update it
  keepRemoved: false 
};