/** The three strands, for the page about the site. */
export interface Person { name: string; years: string; did: string[]; picture?: { file: string; alt: string; width: number; height: number; credit: string; url: string } }
export const PEOPLE: Person[] = [
  { name: 'Kurt Gödel', years: '1906 to 1978', did: [
    'In 1931, at twenty-five, he showed that any consistent set of rules strong enough for ordinary arithmetic leaves some true statements about numbers unproved. He did it by teaching arithmetic to talk about itself.' ] },
  { name: 'M. C. Escher', years: '1898 to 1972', did: [
    'A Dutch printmaker who was no mathematician, by his own account, and whom mathematicians could not leave alone. He drew stairs, hands and tiled planes that are right in every part and impossible as a whole.',
    'His prints are still in copyright, so none is shown here. Go and look at them: Print Gallery first.' ] },
  { name: 'Johann Sebastian Bach', years: '1685 to 1750', did: [
    'In 1747 he visited Frederick the Great, who gave him a theme and asked for a fugue on it. Bach improvised one, then went home and made the Musical Offering: fugues, a sonata, and canons set as riddles, one that can be read backwards and one that climbs for ever.' ] },
];
