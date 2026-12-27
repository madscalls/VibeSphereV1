const videos = [
  // R&B
  ["rnb", "Blinding Lights", "The Weeknd", "4NRXx6U8ABQ"],
  ["rnb", "No Scrubs", "TLC", "FrLequ6dUdM"],
  ["rnb", "Fallin'", "Alicia Keys", "Urdlvw0SSEc"],
  ["rnb", "Ordinary People", "John Legend", "PIh07c_P4hc"],

  // Alternative
  ["alternative", "Do I Wanna Know?", "Arctic Monkeys", "bpOSxM0rNPM"],
  ["alternative", "The Less I Know the Better", "Tame Impala", "2SUwOgmvzK4"],
  ["alternative", "Feel Good Inc.", "Gorillaz", "HyHNuVaZJ-k"],
  ["alternative", "Somebody That I Used to Know", "Gotye", "8UVNT4wvIGY"],

  // Reggae
  ["reggae", "Could You Be Loved", "Bob Marley", "1ti2YCFgCoI"],
  ["reggae", "Red Red Wine", "UB40", "zXt56MB-3vc"],
  ["reggae", "Here Comes the Hotstepper", "Ini Kamoze", "w0N4twV28Mw"],
  ["reggae", "Sweat", "Inner Circle", "uc2UEfWjvo8"],

  // EDM
  ["edm", "Levels", "Avicii", "_ovdm2yX4MA"],
  ["edm", "Animals", "Martin Garrix", "gCYcHz2k5x0"],
  ["edm", "Titanium", "David Guetta ft. Sia", "JRfuAukYTKg"],
  ["edm", "Alone", "Marshmello", "ALZHF5UqnU4"],

  // Hip-Hop
  ["hip-hop", "Lose Yourself", "Eminem", "_Yhyp-_hX2s"],
  ["hip-hop", "HUMBLE.", "Kendrick Lamar", "tvTRZJ-4EyI"],
  ["hip-hop", "God's Plan", "Drake", "xpVfcZ0ZcFM"],
  ["hip-hop", "Hey Ya!", "Outkast", "PWgvGjAhvIw"],

  // Country
  ["country", "Tennessee Whiskey", "Chris Stapleton", "4zAThXFOy2c"],
  ["country", "Cruise", "Florida Georgia Line", "8PvebsWcpto"],
  ["country", "Wagon Wheel", "Darius Rucker", "hvKyBcCDOB4"],
  ["country", "Jolene", "Dolly Parton", "Ixrje2rXLMA"],

  // Rock
  ["rock", "Numb", "Linkin Park", "kXYiU_JCYtU"],
  ["rock", "Everlong", "Foo Fighters", "eBG7P-K-r1Y"],
  ["rock", "Smells Like Teen Spirit", "Nirvana", "hTWKbfoikeg"],
  ["rock", "Seven Nation Army", "The White Stripes", "0J2QdDbelmY"],

  // Pop
  ["pop", "Shake It Off", "Taylor Swift", "nfWlot6h_JM"],
  ["pop", "Levitating", "Dua Lipa", "TUVcZfQe-Kw"],
  ["pop", "Bad Guy", "Billie Eilish", "DyDfgMOUjCI"],
  ["pop", "As It Was", "Harry Styles", "H5v3kku4y6Q"],
];

export const mockVideos = videos.map(
  ([genre, title, artist, youtubeId]) => ({
    id: youtubeId,
    youtubeId,
    title,
    artist,
    genre,

    thumbnail:
      `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,

    watchUrl:
      `https://www.youtube.com/watch?v=${youtubeId}`,
  })
);