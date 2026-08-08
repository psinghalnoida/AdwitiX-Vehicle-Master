// Pilot list of sources the daily extraction job monitors and parses.
//
// NOTE ON SOURCE CHOICE: this pipeline runs from an environment with no web
// browsing access, so exact current OEM brochure/spec-page URLs couldn't be
// verified before shipping this. Rather than hardcode guessed OEM URLs that
// might 404, this pilot list points at stable, server-rendered public
// reference pages (Wikipedia) that reliably exist and don't require a JS
// runtime to render — the fetch step below is a plain HTTP GET, not a
// headless browser. Swap `url` for a real OEM brochure/spec page per target
// whenever you've confirmed one that's stable; nothing else needs to change.
export interface ExtractionTarget {
  url: string;
  manufacturerHint: string;
  modelHint: string;
  categoryHint: 'Passenger Vehicle' | 'Commercial Vehicle' | 'Two-Wheeler';
}

export const EXTRACTION_TARGETS: ExtractionTarget[] = [
  {
    url: 'https://en.wikipedia.org/wiki/Maruti_Suzuki_Swift',
    manufacturerHint: 'Maruti Suzuki',
    modelHint: 'Swift',
    categoryHint: 'Passenger Vehicle',
  },
  {
    url: 'https://en.wikipedia.org/wiki/Tata_Nexon',
    manufacturerHint: 'Tata Motors',
    modelHint: 'Nexon EV',
    categoryHint: 'Passenger Vehicle',
  },
  {
    url: 'https://en.wikipedia.org/wiki/Mahindra_Thar',
    manufacturerHint: 'Mahindra',
    modelHint: 'Thar Roxx',
    categoryHint: 'Passenger Vehicle',
  },
  {
    url: 'https://en.wikipedia.org/wiki/Royal_Enfield_Guerrilla_450',
    manufacturerHint: 'Royal Enfield',
    modelHint: 'Guerrilla 450',
    categoryHint: 'Two-Wheeler',
  },
  {
    url: 'https://en.wikipedia.org/wiki/Tata_Ace',
    manufacturerHint: 'Tata Motors Commercial',
    modelHint: 'Ace EV',
    categoryHint: 'Commercial Vehicle',
  },
];
