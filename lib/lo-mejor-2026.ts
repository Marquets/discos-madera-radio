export type Disco = { title: string; artist: string; cover: string; url: string; comment?: string };

export type Top = { name: string; discos: Disco[] };

// Title, artist and cover copied from Spotify once, from each album's link, so the page never asks Spotify
export const TOPS: Top[] = [
  {
    name: "Marco",
    discos: [
      { title: "Live at Carnegie Hall", artist: "Cameron Winter", cover: "https://i.scdn.co/image/ab67616d0000b2739f7045289e0dc19f1d45aa5d", url: "https://open.spotify.com/album/5FjFRlo7diqzHNpVz5wJCt" },
      { title: "It Goes On", artist: "Westside Cowboy", cover: "https://i.scdn.co/image/ab67616d0000b27359b4c22ba76349483371d480", url: "https://open.spotify.com/album/3dWKCKeiWtxjDNPTbGCQTO" },
      { title: "The Holy Cross Tigers", artist: "Twisted Teens", cover: "https://i.scdn.co/image/ab67616d0000b2739d3cb1617c4102f951a24e8b", url: "https://open.spotify.com/album/34rN1EeWCYWzPCwIaUXqQr" },
      { title: "miel", artist: "kiut", cover: "https://i.scdn.co/image/ab67616d0000b2730217f28fa15ac316a9ba1c7d", url: "https://open.spotify.com/album/64bqwmRaCs1IYqBTMNbA7K" },
      { title: "Un Sol dentro", artist: "Las Nietas del Charli", cover: "https://i.scdn.co/image/ab67616d0000b2737cc1a28a73e5f51cd3ff9215", url: "https://open.spotify.com/album/4xFxPU5N0Er8jCSzt36fje" },
      { title: "Look For Your Mind!", artist: "The Lemon Twigs", cover: "https://i.scdn.co/image/ab67616d0000b273e45094c8e7387ddb85f82e12", url: "https://open.spotify.com/album/4TSzbco3bzQfnqj3KL196w" },
      { title: "Train on the Island", artist: "Aldous Harding", cover: "https://i.scdn.co/image/ab67616d0000b27373870381d130b608e2deb080", url: "https://open.spotify.com/album/0AePRMHymMl4oHBb5EuGiV" },
      { title: "Autosmile", artist: "@", cover: "https://i.scdn.co/image/ab67616d0000b27393c812017763535bb202b703", url: "https://open.spotify.com/album/53a19c7TkUcgvZ1lnPLQCr" },
      { title: "Massive Champion", artist: "Getdown Services", cover: "https://i.scdn.co/image/ab67616d0000b2733f792df378fd3d1ffaffd5d5", url: "https://open.spotify.com/album/0mL98BOnYAVFSCYV9x5ZXK" },
      { title: "Vol.II", artist: "Angine de Poitrine", cover: "https://i.scdn.co/image/ab67616d0000b2734821b77fd92093513d7634b5", url: "https://open.spotify.com/album/3FqqIeynZXFBcyLS9FlWMo" },
    ],
  },
  {
    name: "Elio",
    discos: [
      { title: "Florida Water Blues", artist: "Twisted Teens", cover: "https://i.scdn.co/image/ab67616d0000b2739dbda16a455f45e9b9ba6321", url: "https://open.spotify.com/album/2Gyxm1N8hGyBgVdApmpm4I", comment: "Garaje, rock" },
      { title: "Live at Carnegie Hall", artist: "Cameron Winter", cover: "https://i.scdn.co/image/ab67616d0000b2739f7045289e0dc19f1d45aa5d", url: "https://open.spotify.com/album/5FjFRlo7diqzHNpVz5wJCt", comment: "Singer-songwriter" },
      { title: "eye/spy/skinwalker", artist: "Junior Mesa", cover: "https://i.scdn.co/image/ab67616d0000b273de7f63aa10d8a915a55a5d8c", url: "https://open.spotify.com/album/7479Jqvx8n82LzeDjZ9uWK", comment: "Indie pop" },
      { title: "It's a Hell of an Age", artist: "Madra Salach", cover: "https://i.scdn.co/image/ab67616d0000b2730db56d2cc45cfb3a6956eb2f", url: "https://open.spotify.com/album/6oZmZb6MX4lhYPN6v3sD2S", comment: "Rock/folk" },
      { title: "Train on the Island", artist: "Aldous Harding", cover: "https://i.scdn.co/image/ab67616d0000b27373870381d130b608e2deb080", url: "https://open.spotify.com/album/0AePRMHymMl4oHBb5EuGiV", comment: "Folk" },
      { title: "Your Day Will Come", artist: "Chanel Beads", cover: "https://i.scdn.co/image/ab67616d0000b2736692913a50453073957e1bfa", url: "https://open.spotify.com/album/2e1eja8MYlw9fn7v48ZFlU", comment: "Dream pop" },
      { title: "Un Sol dentro", artist: "Las Nietas del Charli", cover: "https://i.scdn.co/image/ab67616d0000b2737cc1a28a73e5f51cd3ff9215", url: "https://open.spotify.com/album/4xFxPU5N0Er8jCSzt36fje", comment: "Folk" },
      { title: "Philadelphia's been good to me", artist: "Kurt Vile", cover: "https://i.scdn.co/image/ab67616d0000b2736fc26b002a2cf7d25f90cd72", url: "https://open.spotify.com/album/5AfELtBFbN1hM75hgqc7FI", comment: "Rock" },
      { title: "Si El Mundo Fuera Perfecto", artist: "Guxo", cover: "https://i.scdn.co/image/ab67616d0000b2731166ebac4bc9d62cfc4aba6d", url: "https://open.spotify.com/album/3hOpIodKGNV2YHcKGacFEb" },
      { title: "The Womack Sisters", artist: "The Womack Sisters", cover: "https://i.scdn.co/image/ab67616d0000b273359d25b180ae95c95cde86b8", url: "https://open.spotify.com/album/7DM9ZgCLCWorHqBB1GsjRh", comment: "Soul" },
    ],
  },
  {
    name: "Alex",
    discos: [
      { title: "Fidelity", artist: "Yaya Bey", cover: "https://i.scdn.co/image/ab67616d0000b273270dc4a1c4927e260c24301c", url: "https://open.spotify.com/album/4gT5itNBVYzC9jcgMvvOUa" },
      // Four Tet's symbols alias; the real title is hundreds of stacked symbols, so this is a piece of it, minus the enclosing circles, which show as empty boxes
      { title: "☼◞⊖◟ ∷፨◉☼◞⊖◟☼ꉂꆭ(☼❁)ᕗ", artist: "Four Tet", cover: "https://i.scdn.co/image/ab67616d0000b27302c4e76b6017ba6091d58e11", url: "https://open.spotify.com/album/6OxEdoTceemiC0d7GgdXEz" },
      { title: "Just Like Fire", artist: "E.VAX, Ratatat", cover: "https://i.scdn.co/image/ab67616d0000b273d0b65f87b2475e6c2552e4de", url: "https://open.spotify.com/album/2viAtDQOMudvTXVAgsItKk" },
      { title: "The Holy Cross Tigers", artist: "Twisted Teens", cover: "https://i.scdn.co/image/ab67616d0000b2739d3cb1617c4102f951a24e8b", url: "https://open.spotify.com/album/34rN1EeWCYWzPCwIaUXqQr" },
      { title: "Melodie", artist: "Slow Pulp", cover: "https://i.scdn.co/image/ab67616d0000b2735d1274a8274ff426c48e95e6", url: "https://open.spotify.com/album/3pCuWK1YLBdu96F3wIGqjy" },
      { title: "eye/spy/skinwalker", artist: "Junior Mesa", cover: "https://i.scdn.co/image/ab67616d0000b273de7f63aa10d8a915a55a5d8c", url: "https://open.spotify.com/album/7479Jqvx8n82LzeDjZ9uWK" },
      { title: "fabric presents Mount Kimbie (Mixed)", artist: "Mount Kimbie", cover: "https://i.scdn.co/image/ab67616d0000b273ce93eec4a8f1af940a362dd4", url: "https://open.spotify.com/album/5UkmiDSHUuzho7wsAKriDZ" },
      { title: "New Season", artist: "Sylvie", cover: "https://i.scdn.co/image/ab67616d0000b2739118a2c92c50d1c2a3a78a4d", url: "https://open.spotify.com/album/0Hci3QTWU3ErP8pXyDq7SU" },
      { title: "Singing", artist: "Gia Margaret", cover: "https://i.scdn.co/image/ab67616d0000b2731c338fd56753e69a5ac621cc", url: "https://open.spotify.com/album/1h0ikRmxNYZFYR0s7xurzf" },
      { title: "Mere Mortals", artist: "Floating Points, San Francisco Ballet Orchestra", cover: "https://i.scdn.co/image/ab67616d0000b273d29699a86f26f0e1df161d16", url: "https://open.spotify.com/album/5JWvyPjFyevnStpAe6vMuU" },
    ],
  },
];

/** The tops written here plus the approved ones, minus any that is an earlier version of one of these: more than half its discs in common */
export const conFijos = (aprobados: Top[]): Top[] => [
  ...TOPS,
  ...aprobados.filter((a) => !TOPS.some((fijo) => a.discos.filter((d) => fijo.discos.some((f) => f.url === d.url)).length > fijo.discos.length / 2)),
];
