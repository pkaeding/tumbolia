/** The three strands, for the page about the site. */
export interface Picture { file: string; alt: string; width: number; height: number; credit: string; url: string }
export interface Person { name: string; years: string; did: string[]; picture?: Picture; second?: Picture; /** Lines of arithmetic, shown as one number in place of a face. */ rules?: string[] }
export const PEOPLE: Person[] = [
  { name: 'Kurt Gödel', years: '1906 to 1978', did: [
    'In 1931, at twenty-five, he showed that no set of rules that a machine could follow can prove everything that is true about numbers, unless it also proves things that are false. He did it by teaching arithmetic to talk about itself.',
    'In place of his face, here are the opening rules of arithmetic, turned into a single number in his way.' ],
    rules: ['∀a:~Sa=0', '∀a:(a+0)=a', '∀a:∀a′:(a+Sa′)=S(a+a′)', '∀a:(a·0)=0', '∀a:∀a′:(a·Sa′)=((a·a′)+a)'] },
  { name: 'M. C. Escher', years: '1898 to 1972', did: [
    'A Dutch printmaker who was no mathematician, by his own account, and whom mathematicians could not leave alone. He drew stairs, hands and tiled planes that are right in every part and impossible as a whole.',
    'The Dutch post office asked him for stamps, and those are free to show: here is his globe tied in post horns, from 1949. His prints are still in copyright, so none is here. Go and look at them: Print Gallery first.' ],
    picture: { file: './people/escher.png', alt: 'Escher in profile, an old man with a white beard and swept back hair', width: 420, height: 560, credit: 'After a photograph by Hans Peters, Anefo, 1971, CC0', url: 'https://commons.wikimedia.org/wiki/File:Maurits_Cornelis_Escher.jpg' },
    second: { file: './people/stamps.png', alt: 'Two Dutch stamps of 1949 for the Universal Postal Union: a globe wound round with post horns', width: 640, height: 316, credit: 'Dutch post office and M. C. Escher, 1949, public domain', url: 'https://commons.wikimedia.org/wiki/File:Postzegel_NL_nr542-543.jpg' } },
  { name: 'Johann Sebastian Bach', years: '1685 to 1750', did: [
    'In 1747 he visited Frederick the Great, who gave him a theme and asked for a fugue on it, a piece in which several voices chase the same tune. Bach made one up on the spot, then went home and made the Musical Offering: fugues, a sonata, and a set of musical riddles, one that can be read backwards and one that climbs for ever.' ],
    picture: { file: './people/bach.png', alt: 'Bach in a white wig and dark coat, looking straight at you', width: 420, height: 531, credit: 'After the painting by E. G. Haussmann, public domain', url: 'https://commons.wikimedia.org/wiki/File:Johann_Sebastian_Bach.jpg' } },
];
