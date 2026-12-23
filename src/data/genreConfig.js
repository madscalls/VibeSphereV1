export const GENRES = [
  {
    id: "rnb",
    label: "R&B",
    color: "#B66DFF",
  },
  {
    id: "alternative",
    label: "Alternative",
    color: "#39F9EC",
  },
  {
    id: "reggae",
    label: "Reggae",
    color: "#00B86B",
  },
  {
    id: "edm",
    label: "EDM",
    color: "#A8FF00",
  },
  {
    id: "hip-hop",
    label: "Hip-Hop",
    color: "#F2FF49",
  },
  {
    id: "country",
    label: "Country",
    color: "#FF962E",
  },
  {
    id: "rock",
    label: "Rock",
    color: "#FF304F",
  },
  {
    id: "pop",
    label: "Pop",
    color: "#FF47B3",
  },
];

export function getGenre(genreId) {
  return GENRES.find(
    (genre) => genre.id === genreId
  ) ?? null;
}

export function getRandomGenre(currentGenre) {
  const choices = GENRES.filter(
    (genre) => genre.id !== currentGenre
  );

  return choices[
    Math.floor(Math.random() * choices.length)
  ].id;
}