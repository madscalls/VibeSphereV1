const genres = [
  "Pop",
  "Country",
  "Hip Hop",
  "EDM",
  "R&B",
  "Rock",
  "Alternative",
  "Reggae",
];

export const mockVideos = Array.from(
  { length: 100 },
  (_, index) => ({
    id: index + 1,
    title: `Music Video ${index + 1}`,
    artist: `Artist ${index + 1}`,
    genre: genres[index % genres.length],
    thumbnail: null,
  })
);