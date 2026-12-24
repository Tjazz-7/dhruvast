import type { FeedItem, FeedTopic } from './videos'

// Quick facts, each taken from the page it cites. `evidence` is wording that
// appears on that page, which `npm run check-links` confirms is still there.
const fact = (
  slug: string,
  topic: FeedTopic,
  source: string,
  sourceUrl: string,
  evidence: string,
  title: string,
  body: string,
  tags: string[],
): FeedItem => ({ id: `fact-${slug}`, kind: 'fact', topic, channel: source, sourceUrl, evidence, title, body, tags })

export const FEED_FACTS: FeedItem[] = [

  fact('music-brain', 'science', 'NIH Complementary Health Center', 'https://www.nccih.nih.gov/health/music-and-health-what-you-need-to-know', 'thinking, sensation, movement, and emotion', 'Music lights up many parts of the brain', 'Playing or hearing music switches on brain areas tied to thought, the senses, movement, and feelings, all at once.', ['brain', 'psychology']),

  fact('dartmouth', 'ai', 'Dartmouth College', 'https://home.dartmouth.edu/about/artificial-intelligence-ai-coined-dartmouth', 'Dartmouth Summer Research Project', 'Where AI got started', 'AI as a field traces back to a 1956 summer workshop at Dartmouth, where a handful of researchers met to work on machines that learn and reason.', ['history', 'machine learning']),
  fact('transformer', 'ai', 'arXiv', 'https://arxiv.org/abs/1706.03762', 'based solely on attention mechanisms', 'The paper behind ChatGPT-style AI', 'The 2017 paper “Attention Is All You Need” proposed the Transformer, a network built solely on attention, with no recurrence or convolutions.', ['transformer', 'attention']),
  fact('alphafold', 'ai', 'The Nobel Prize', 'https://www.nobelprize.org/prizes/chemistry/2024/press-release/', '50-year-old problem', 'An AI model behind a Nobel Prize', 'Demis Hassabis and John Jumper built an AI that cracked a puzzle biologists had chased for five decades: working out the shapes proteins fold into.', ['alphafold', 'biology']),
  fact('turing', 'ai', 'Stanford Encyclopedia of Philosophy', 'https://plato.stanford.edu/entries/turing-test/', 'Imitation Game', 'Turing’s better question', 'Instead of asking whether machines can think, Alan Turing asked whether a digital computer could do well in what he called the Imitation Game.', ['history', 'philosophy']),

  fact('python', 'cs', 'Python.org', 'https://www.python.org/doc/essays/foreword/', 'Christmas', 'Python began as a holiday hobby', 'In December 1989, Guido van Rossum wanted a hobby project for the week around Christmas. He named it after Monty Python’s Flying Circus.', ['python', 'history']),
  fact('unicode', 'cs', 'The Unicode Consortium', 'https://www.unicode.org/standard/WhatIsUnicode.html', 'unique number', 'Every character has a number', 'Unicode gives each character its own code number, so the same text reads correctly on any device, in any app, in any language.', ['text', 'encoding']),
  fact('git', 'cs', 'Pro Git', 'https://git-scm.com/book/en/v2/Getting-Started-A-Short-History-of-Git', 'BitKeeper', 'Before Git, there were patches', 'From 1991 to 2002, changes to the Linux kernel traveled as patch files and archives. Git came later, from the project’s search for a better way.', ['git', 'linux', 'history']),
  fact('packet', 'cs', 'Computer History Museum', 'https://www.computerhistory.org/internethistory/1960s/', 'the English inventor of packet switching, Donald Davies', 'The inventor of packet switching', 'While the U.S. was planning ARPANET, Donald Davies, who invented packet switching, was designing his own network at Britain’s National Physical Laboratory.', ['internet', 'network', 'history']),

  fact('birthday', 'math', 'Wolfram MathWorld', 'https://mathworld.wolfram.com/BirthdayProblem.html', '1, 23, 88', 'The birthday surprise', 'You need just 23 people for at least a 50% chance that two of them share a birthday.', ['probability', 'puzzle']),
  fact('millennium', 'math', 'Clay Mathematics Institute', 'https://www.claymath.org/millennium-problems/', 'Millennium Prize', 'A million dollars per proof', 'The Clay Institute set aside $7 million for seven Millennium Prize Problems: $1 million for the solution to each.', ['theory', 'puzzle']),
  fact('ramanujan', 'math', 'MacTutor, University of St Andrews', 'https://mathshistory.st-andrews.ac.uk/Biographies/Ramanujan/', 'In January 1913 Ramanujan wrote to G H Hardy', 'The letter that changed a life', 'In January 1913, Ramanujan, with no university education, wrote to G. H. Hardy and enclosed a long list of unproved theorems.', ['history', 'number theory']),
  fact('wiles', 'math', 'MacTutor, University of St Andrews', 'https://mathshistory.st-andrews.ac.uk/Biographies/Wiles/', 'began while he was studying at King\'s College School', 'A school-age obsession', 'Andrew Wiles, who later proved Fermat’s Last Theorem, first got interested in the problem while he was still at school.', ['history', 'number theory']),

  fact('second', 'science', 'NIST', 'https://www.nist.gov/si-redefinition/second-introduction', 'defined using cesium atoms', 'A second is measured in atoms', 'The official second is set by cesium atoms, and commercial cesium clocks drift by less than one three-millionth of a second over a whole year.', ['physics', 'time']),
  fact('genome', 'science', 'NIH Genome Institute', 'https://www.genome.gov/about-genomics/educational-resources/fact-sheets/human-genomic-variation', '~99.6% identical', 'We’re almost genetically identical', 'Line up any person’s DNA against a reference human genome and, on average, about 99.6% of it matches.', ['biology', 'genetics']),

  fact('venus', 'space', 'NASA', 'https://science.nasa.gov/venus/venus-facts/', '243 Earth days', 'A day longer than a year', 'One spin of Venus takes 243 Earth days, but a trip around the Sun takes just 225, so its day outlasts its year.', ['planets']),
  fact('iss', 'space', 'NASA', 'https://www.nasa.gov/international-space-station/space-station-facts-and-figures/', '16 sunrises', '16 sunrises a day', 'In 24 hours, the International Space Station orbits Earth 16 times, passing through 16 sunrises and sunsets.', ['astronauts']),
  fact('voyager', 'space', 'NASA', 'https://science.nasa.gov/mission/voyager/voyager-1/', 'interstellar space', 'Still sending postcards', 'Voyager 1 left Earth in 1977 headed for Jupiter and Saturn. In August 2012 it passed into interstellar space, and it’s still sending data home.', ['travel']),
  fact('saturn', 'space', 'NASA', 'https://science.nasa.gov/saturn/facts/', 'shattered moons', 'What Saturn’s rings are made from', 'Scientists think Saturn’s rings are bits of comets, asteroids, or broken-up moons, pulled apart by the planet’s strong gravity.', ['planets']),

  fact('fdic', 'money', 'FDIC', 'https://www.fdic.gov/resources/deposit-insurance/', 'insured to at least $250,000', 'Your bank account has a safety net', 'If your bank is FDIC-insured, your money there is covered up to at least $250,000, with nothing to sign up for.', ['banking']),
  fact('compound', 'money', 'Investor.gov (U.S. SEC)', 'https://www.investor.gov/introduction-investing/investing-basics/glossary/compound-interest', 'accumulated interest', 'Interest on your interest', 'Compound interest is interest paid on the principal and on interest that has already accumulated, which is why starting early matters.', ['investing']),
  fact('credit', 'money', 'Consumer Financial Protection Bureau', 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-score-en-315/', 'prediction of your credit behavior', 'What a credit score really is', 'A credit score estimates whether you’ll repay borrowed money on schedule. Some landlords check it before renting to you.', ['debt', 'credit']),
  fact('index-fund', 'money', 'Investor.gov (U.S. SEC)', 'https://www.investor.gov/introduction-investing/investing-basics/glossary/index-fund', 'passive investment strategy', 'What an index fund does', 'An index fund simply tracks a market index, aiming to earn roughly what that index earns, minus its fees.', ['investing', 'markets']),

  fact('pavlov', 'science', 'The Nobel Prize', 'https://www.nobelprize.org/prizes/medicine/1904/pavlov/biographical/', 'conditioned reflexes', 'Psychology by way of digestion', 'Ivan Pavlov set out to study digestion, and that work turned into a whole new science of conditioned reflexes.', ['history', 'behavior']),
  fact('kahneman', 'money', 'The Nobel Prize', 'https://www.nobelprize.org/prizes/economic-sciences/2002/kahneman/facts/', 'cognitive psychology', 'A psychologist’s economics prize', 'Daniel Kahneman drew on cognitive psychology to understand how people really make economic decisions, and shared the 2002 economics prize.', ['decisions', 'economics']),

  fact('wright', 'science', 'U.S. National Park Service', 'https://www.nps.gov/wrbr/learn/historyculture/thefirstflight.htm', '852 feet in 59 seconds', 'Aviation’s first day', 'The Wright brothers’ first flight covered about 120 feet. By the fourth flight that same day, Wilbur flew 852 feet in 59 seconds.', ['flight', 'invention']),
  fact('curie', 'science', 'The Nobel Prize', 'https://www.nobelprize.org/stories/women-who-changed-science/marie-curie/', 'first woman to receive a Nobel Prize', 'Two sciences, two Nobels', 'Marie Curie became the first woman awarded a Nobel Prize, in 1903, and later won another one in a different science.', ['science', 'physics']),


  fact('ocean', 'climate', 'NOAA', 'https://oceanservice.noaa.gov/facts/exploration.html', 'tiny fraction', 'Most of the ocean is a mystery', 'The ocean covers most of the planet, yet people have explored only a small slice of it.', ['ocean']),
  fact('ice-ages', 'climate', 'NASA', 'https://science.nasa.gov/climate-change/evidence/', '11,700 years', 'Civilization began after an ice age', 'The last ice age ended about 11,700 years ago, opening the steadier climate in which human civilization took off.', ['warming', 'history']),
  fact('gulf-stream', 'climate', 'NOAA', 'https://www.noaa.gov/education/resource-collections/ocean-coasts/ocean-currents', 'warm Gulf Stream current', 'The ocean moves heat around', 'The warm Gulf Stream current runs along the U.S. East Coast, carrying heat northward toward cooler high latitudes.', ['ocean', 'atmosphere']),


]
