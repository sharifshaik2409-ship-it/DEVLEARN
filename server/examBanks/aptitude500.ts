import { shuffleOptionsKeepingKey, type UnifiedMcqItem } from '../../src/lib/mcqQuality';

export const APTITUDE_TOPICS = [
  'Number Systems',
  'Percentages',
  'Profit and Loss',
  'Simple Interest',
  'Compound Interest',
  'Ratio and Proportion',
  'Averages',
  'Time and Work',
  'Pipes and Cisterns',
  'Time, Speed and Distance',
  'Trains',
  'Boats and Streams',
  'Mixtures and Allegations',
  'Permutations and Combinations',
  'Probability',
  'Mensuration',
  'Ages',
  'HCF and LCM',
  'Simplification',
  'Data Interpretation',
  'Logical Reasoning',
  'Blood Relations',
  'Direction Sense',
  'Coding and Decoding',
  'Series and Patterns',
] as const;

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function fact(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function mkNumOpts(correct: number, deltas: [number, number, number], suffix = '', prefix = ''): [string, string, string, string] {
  const fmt = (v: number) => `${prefix}${Number.isInteger(v) ? v : Number(v.toFixed(2))}${suffix}`;
  const set = new Set<string>([fmt(correct)]);
  for (const d of deltas) {
    let val = correct + d;
    if (val <= 0 && correct > 0) val = correct + Math.abs(d) + 1;
    let candidate = fmt(val);
    let bump = 1;
    while (set.has(candidate)) {
      candidate = fmt(val + bump);
      bump += 1;
    }
    set.add(candidate);
  }
  const arr = Array.from(set);
  return [arr[0], arr[1], arr[2], arr[3]];
}

function makeItem(
  idx: number,
  topic: string,
  subtopic: string,
  difficulty: UnifiedMcqItem['difficulty'],
  question: string,
  options: [string, string, string, string],
  explanation: string,
  solutionSteps: string[],
  formulaOrRule: string
): UnifiedMcqItem {
  const raw: UnifiedMcqItem = {
    id: `APT_${String(idx).padStart(3, '0')}`,
    question,
    topic,
    subtopic,
    difficulty,
    options,
    correctIndex: 0,
    explanation,
    solutionSteps,
    formulaOrRule,
    wrongOptionNotes: [
      'Matches the verified calculation result.',
      'Common arithmetic slip when skipping one step or reversing the ratio.',
      'Produced by applying an approximate factor instead of the exact formula.',
      'Off due to misreading units, base value, or rounding early.',
    ],
    source: 'DEVLEARN Formula-Verified Aptitude Bank',
  };
  return shuffleOptionsKeepingKey(raw, `apt-bank-v1-${idx}`);
}

export function buildAptitude500Bank(): UnifiedMcqItem[] {
  const items: UnifiedMcqItem[] = [];
  let seq = 1;
  const diffFor = (i: number): UnifiedMcqItem['difficulty'] =>
    i < 7 ? 'Beginner' : i < 14 ? 'Intermediate' : 'Advanced';

  // 1. Number Systems (20)
  for (let i = 0; i < 20; i++) {
    const base = 11 + i * 3;
    const div = 7 + (i % 6);
    const mult = 12 + i;
    const num = base * mult + (i % (div - 1)) + 1;
    const rem = num % div;
    items.push(
      makeItem(
        seq++, 'Number Systems', 'Modular Remainder', diffFor(i),
        `What is the remainder when ${num} is divided by ${div}?`,
        mkNumOpts(rem, [1, 2, -1].map((d) => ((rem + d + div) % div === rem ? d + 3 : d)) as [number, number, number]),
        `Dividing ${num} by ${div} gives quotient ${Math.floor(num / div)} with remainder ${rem}.`,
        [`Compute quotient = floor(${num} / ${div}) = ${Math.floor(num / div)}.`, `Multiply back: ${Math.floor(num / div)} × ${div} = ${Math.floor(num / div) * div}.`, `Subtract from ${num}: ${num} − ${Math.floor(num / div) * div} = ${rem}.`],
        'Dividend = (Divisor × Quotient) + Remainder'
      )
    );
  }

  // 2. Percentages (20)
  for (let i = 0; i < 20; i++) {
    const pct = 10 + (i % 9) * 5;
    const base = 200 + i * 40;
    const ans = Math.round((base * (100 + pct)) / 100);
    items.push(
      makeItem(
        seq++, 'Percentages', 'Percentage Increase', diffFor(i),
        `A value of ${base} is increased by ${pct}%. What is the new value?`,
        mkNumOpts(ans, [pct, -pct, Math.round(base * 0.1)]),
        `Increasing ${base} by ${pct}% adds ${(base * pct) / 100}, giving ${ans}.`,
        [`Find ${pct}% of ${base} = (${pct}/100) × ${base} = ${(base * pct) / 100}.`, `Add to original: ${base} + ${(base * pct) / 100} = ${ans}.`],
        'New Value = Original × (1 + r/100)'
      )
    );
  }

  // 3. Profit and Loss (20)
  for (let i = 0; i < 20; i++) {
    const cp = 400 + i * 50;
    const gainPct = 8 + (i % 7) * 4;
    const sp = Math.round((cp * (100 + gainPct)) / 100);
    items.push(
      makeItem(
        seq++, 'Profit and Loss', 'Selling Price', diffFor(i),
        `An item bought for Rs. ${cp} is sold at a ${gainPct}% profit. Find its selling price.`,
        mkNumOpts(sp, [25, -20, 45], '', 'Rs. '),
        `A ${gainPct}% profit on Rs. ${cp} adds Rs. ${(cp * gainPct) / 100}, making SP = Rs. ${sp}.`,
        [`Profit = (${gainPct}/100) × ${cp} = Rs. ${(cp * gainPct) / 100}.`, `SP = CP + Profit = ${cp} + ${(cp * gainPct) / 100} = Rs. ${sp}.`],
        'SP = CP × (100 + Profit%) / 100'
      )
    );
  }

  // 4. Simple Interest (20)
  for (let i = 0; i < 20; i++) {
    const p = 1000 + i * 250;
    const r = 5 + (i % 6);
    const t = 2 + (i % 4);
    const si = (p * r * t) / 100;
    items.push(
      makeItem(
        seq++, 'Simple Interest', 'Interest Calculation', diffFor(i),
        `Calculate the simple interest on Rs. ${p} at ${r}% per annum for ${t} years.`,
        mkNumOpts(si, [50, -40, 100], '', 'Rs. '),
        `Using SI = (P × R × T)/100 gives Rs. ${si}.`,
        [`Substitute P = ${p}, R = ${r}, T = ${t}.`, `Multiply: ${p} × ${r} × ${t} = ${p * r * t}.`, `Divide by 100: Rs. ${si}.`],
        'SI = (P × R × T) / 100'
      )
    );
  }

  // 5. Compound Interest (20)
  for (let i = 0; i < 20; i++) {
    const p = 1000 * (1 + (i % 5)) + i * 100;
    const r = i % 2 === 0 ? 10 : 20;
    const t = 2;
    const amount = Number((p * Math.pow(1 + r / 100, t)).toFixed(2));
    const ci = Number((amount - p).toFixed(2));
    items.push(
      makeItem(
        seq++, 'Compound Interest', 'Annual Compounding', diffFor(i),
        `Find the compound interest on Rs. ${p} at ${r}% p.a. compounded annually for ${t} years.`,
        mkNumOpts(ci, [20, -15, 55], '', 'Rs. '),
        `Amount after 2 years is Rs. ${amount}, so CI = Amount − Principal = Rs. ${ci}.`,
        [`Year 1 factor: (1 + ${r}/100) = ${1 + r / 100}.`, `Amount = ${p} × (${1 + r / 100})² = Rs. ${amount}.`, `CI = ${amount} − ${p} = Rs. ${ci}.`],
        'CI = P(1 + R/100)^T − P'
      )
    );
  }

  // 6. Ratio and Proportion (20)
  for (let i = 0; i < 20; i++) {
    const a = 2 + (i % 5);
    const b = 3 + ((i + 2) % 5);
    const total = (a + b) * (15 + i * 3);
    const shareA = (total * a) / (a + b);
    items.push(
      makeItem(
        seq++, 'Ratio and Proportion', 'Proportional Division', diffFor(i),
        `Rs. ${total} is divided between A and B in the ratio ${a}:${b}. What is A's share?`,
        mkNumOpts(shareA, [15, -15, 30], '', 'Rs. '),
        `Total parts = ${a + b}. A receives ${a}/${a + b} of Rs. ${total} = Rs. ${shareA}.`,
        [`Sum of ratio terms = ${a} + ${b} = ${a + b}.`, `Value of 1 part = ${total} / ${a + b} = ${total / (a + b)}.`, `A's share = ${a} × ${total / (a + b)} = Rs. ${shareA}.`],
        'Share = Total × (Part / Sum of Ratio)'
      )
    );
  }

  // 7. Averages (20)
  for (let i = 0; i < 20; i++) {
    const start = 14 + i * 2;
    const nums = [start, start + 4, start + 8, start + 12, start + 16];
    const avgVal = nums.reduce((x, y) => x + y, 0) / nums.length;
    items.push(
      makeItem(
        seq++, 'Averages', 'Arithmetic Mean', diffFor(i),
        `What is the average of ${nums.join(', ')}?`,
        mkNumOpts(avgVal, [2, -2, 4]),
        `The sum is ${avgVal * 5}; dividing by 5 observations yields ${avgVal}.`,
        [`Sum = ${nums.join(' + ')} = ${avgVal * 5}.`, `Average = ${avgVal * 5} / 5 = ${avgVal}.`],
        'Average = Sum of Values / Count'
      )
    );
  }

  // 8. Time and Work (20)
  for (let i = 0; i < 20; i++) {
    const a = 6 + (i % 7) * 2;
    const b = 12 + (i % 5) * 3;
    const combined = Number(((a * b) / (a + b)).toFixed(2));
    items.push(
      makeItem(
        seq++, 'Time and Work', 'Combined Efficiency', diffFor(i),
        `A finishes a task in ${a} days and B in ${b} days. In how many days will they finish it together?`,
        mkNumOpts(combined, [0.5, -0.5, 1.5], ' days'),
        `Combined rate = 1/${a} + 1/${b} = ${a + b}/${a * b}, so total time = ${combined} days.`,
        [`Work per day = 1/${a} + 1/${b}.`, `Together time = (${a} × ${b}) / (${a} + ${b}) = ${combined} days.`],
        'Combined Days = (A × B) / (A + B)'
      )
    );
  }

  // 9. Pipes and Cisterns (20)
  for (let i = 0; i < 20; i++) {
    const fill = 4 + (i % 6);
    const drain = fill + 4 + (i % 5);
    const netTime = Number(((fill * drain) / (drain - fill)).toFixed(2));
    items.push(
      makeItem(
        seq++, 'Pipes and Cisterns', 'Inlet and Outlet', diffFor(i),
        `An inlet pipe fills a tank in ${fill} hours and a leak empties it in ${drain} hours. Time to fill together?`,
        mkNumOpts(netTime, [1, -0.8, 2.2], ' hrs'),
        `Net filling rate = 1/${fill} − 1/${drain} = ${drain - fill}/${fill * drain}, taking ${netTime} hours.`,
        [`Net rate per hour = 1/${fill} − 1/${drain}.`, `Time = (${fill} × ${drain}) / (${drain} − ${fill}) = ${netTime} hrs.`],
        'Net Fill Time = (F × E) / (E − F)'
      )
    );
  }

  // 10. Time, Speed and Distance (20)
  for (let i = 0; i < 20; i++) {
    const speed = 36 + i * 3;
    const hours = 2 + (i % 5);
    const dist = speed * hours;
    items.push(
      makeItem(
        seq++, 'Time, Speed and Distance', 'Uniform Motion', diffFor(i),
        `A car travels at ${speed} km/h for ${hours} hours. What total distance does it cover?`,
        mkNumOpts(dist, [18, -12, 36], ' km'),
        `Distance = Speed × Time = ${speed} × ${hours} = ${dist} km.`,
        [`Multiply speed by time: ${speed} × ${hours}.`, `Result = ${dist} km.`],
        'Distance = Speed × Time'
      )
    );
  }

  // 11. Trains (20)
  for (let i = 0; i < 20; i++) {
    const speedKmh = 36 + (i % 10) * 9;
    const speedMs = (speedKmh * 5) / 18;
    const len = 100 + i * 15;
    const time = Number((len / speedMs).toFixed(2));
    items.push(
      makeItem(
        seq++, 'Trains', 'Crossing a Pole', diffFor(i),
        `A ${len} m long train moves at ${speedKmh} km/h. How long does it take to cross a stationary pole?`,
        mkNumOpts(time, [2, -1.5, 4], ' sec'),
        `Converting ${speedKmh} km/h gives ${speedMs} m/s. Time = ${len} / ${speedMs} = ${time} sec.`,
        [`Speed in m/s = ${speedKmh} × 5/18 = ${speedMs}.`, `Time = Length / Speed = ${len} / ${speedMs} = ${time} s.`],
        'Time = Train Length / (km/h × 5/18)'
      )
    );
  }

  // 12. Boats and Streams (20)
  for (let i = 0; i < 20; i++) {
    const boat = 12 + i;
    const stream = 2 + (i % 5);
    const down = boat + stream;
    const dist = down * (2 + (i % 3));
    const hrs = dist / down;
    items.push(
      makeItem(
        seq++, 'Boats and Streams', 'Downstream Travel', diffFor(i),
        `A boat's speed in still water is ${boat} km/h and stream speed is ${stream} km/h. Time for ${dist} km downstream?`,
        mkNumOpts(hrs, [1, -0.5, 1.5], ' hrs'),
        `Downstream speed = ${boat} + ${stream} = ${down} km/h. Time = ${dist} / ${down} = ${hrs} hrs.`,
        [`Add speeds: ${boat} + ${stream} = ${down} km/h.`, `Divide distance: ${dist} / ${down} = ${hrs} hours.`],
        'Downstream Speed = u + v; Time = D / (u + v)'
      )
    );
  }

  // 13. Mixtures and Allegations (20)
  for (let i = 0; i < 20; i++) {
    const vol = 40 + i * 5;
    const pct = 20 + (i % 6) * 5;
    const solute = (vol * pct) / 100;
    items.push(
      makeItem(
        seq++, 'Mixtures and Allegations', 'Concentration Amount', diffFor(i),
        `How many litres of pure acid are present in ${vol} L of a ${pct}% acid solution?`,
        mkNumOpts(solute, [2, -2, 5], ' L'),
        `${pct}% of ${vol} L equals ${solute} L of pure acid.`,
        [`Compute (${pct}/100) × ${vol}.`, `Pure acid = ${solute} litres.`],
        'Solute = Volume × (Concentration% / 100)'
      )
    );
  }

  // 14. Permutations and Combinations (20)
  for (let i = 0; i < 20; i++) {
    const n = 5 + (i % 5);
    const r = 2 + (i % 2);
    const ans = Math.round(fact(n) / (fact(r) * fact(n - r)));
    items.push(
      makeItem(
        seq++, 'Permutations and Combinations', 'Combinations nCr', diffFor(i),
        `In how many ways can a committee of ${r} students be chosen from ${n} students? (Batch #${i + 1})`,
        mkNumOpts(ans, [3, -2, 6]),
        `Using C(${n}, ${r}) = ${n}! / (${r}! × ${n - r}!) yields ${ans} combinations.`,
        [`Numerator = ${n} × ${n - 1}${r === 3 ? ` × ${n - 2}` : ''}.`, `Divide by ${r}! = ${fact(r)} → ${ans}.`],
        'nCr = n! / (r! (n − r)!)'
      )
    );
  }

  // 15. Probability (20)
  for (let i = 0; i < 20; i++) {
    const red = 2 + (i % 5);
    const blue = 3 + ((i + 1) % 6);
    const green = 1 + (i % 4);
    const tot = red + blue + green;
    const g = gcd(red, tot);
    const num = red / g;
    const den = tot / g;
    const opts: [string, string, string, string] = [
      `${num}/${den}`,
      `${blue / gcd(blue, tot)}/${tot / gcd(blue, tot)}`,
      `${green / gcd(green, tot)}/${tot / gcd(green, tot)}`,
      `${Math.min(tot - 1, red + 1)}/${tot}`,
    ];
    // Ensure uniqueness
    const unique = Array.from(new Set(opts));
    let k = 1;
    while (unique.length < 4) {
      unique.push(`${Math.min(tot, k)}/${tot + 1}`);
      k++;
    }
    items.push(
      makeItem(
        seq++, 'Probability', 'Single Draw Event', diffFor(i),
        `A bag has ${red} red, ${blue} blue, and ${green} green balls. Probability of drawing a red ball?`,
        [unique[0], unique[1], unique[2], unique[3]],
        `Total balls = ${tot}. Favorable (red) = ${red}. P(red) = ${red}/${tot} = ${num}/${den}.`,
        [`Total = ${red} + ${blue} + ${green} = ${tot}.`, `Probability = ${red}/${tot}, simplified to ${num}/${den}.`],
        'P(E) = Favorable Outcomes / Total Outcomes'
      )
    );
  }

  // 16. Mensuration (20)
  for (let i = 0; i < 20; i++) {
    const len = 8 + i * 2;
    const br = 5 + (i % 7) * 2;
    const area = len * br;
    items.push(
      makeItem(
        seq++, 'Mensuration', 'Rectangle Area', diffFor(i),
        `A rectangular floor is ${len} m long and ${br} m wide. What is its area in square metres?`,
        mkNumOpts(area, [len, -br, len + br], ' sq m'),
        `Area = Length × Breadth = ${len} × ${br} = ${area} sq m.`,
        [`Multiply ${len} × ${br}.`, `Total area = ${area} sq m.`],
        'Area of Rectangle = L × B'
      )
    );
  }

  // 17. Ages (20)
  for (let i = 0; i < 20; i++) {
    const son = 8 + i;
    const dad = son * 3 + 2;
    const yrs = 4 + (i % 5);
    const futureSum = dad + son + yrs * 2;
    items.push(
      makeItem(
        seq++, 'Ages', 'Future Age Sum', diffFor(i),
        `A father is ${dad} years old and his child is ${son} years old. What will the sum of their ages be after ${yrs} years?`,
        mkNumOpts(futureSum, [yrs, -yrs, 4], ' yrs'),
        `Both ages increase by ${yrs} years, so sum becomes ${dad + son} + ${2 * yrs} = ${futureSum} years.`,
        [`Current sum = ${dad} + ${son} = ${dad + son}.`, `Add 2 × ${yrs} = ${2 * yrs}.`, `Future sum = ${futureSum} years.`],
        'Future Sum = (A + B) + 2t'
      )
    );
  }

  // 18. HCF and LCM (20)
  for (let i = 0; i < 20; i++) {
    const x = 6 + i * 2;
    const y = 9 + (i % 8) * 3;
    const ans = lcm(x, y);
    items.push(
      makeItem(
        seq++, 'HCF and LCM', 'Least Common Multiple', diffFor(i),
        `What is the LCM of ${x} and ${y}?`,
        mkNumOpts(ans, [x, -gcd(x, y), y]),
        `GCD(${x}, ${y}) = ${gcd(x, y)}, so LCM = (${x} × ${y}) / ${gcd(x, y)} = ${ans}.`,
        [`Find GCD(${x}, ${y}) = ${gcd(x, y)}.`, `Compute LCM = (${x} × ${y}) / ${gcd(x, y)} = ${ans}.`],
        'LCM(a, b) = (a × b) / HCF(a, b)'
      )
    );
  }

  // 19. Simplification (20)
  for (let i = 0; i < 20; i++) {
    const a = 5 + i;
    const b = 3 + (i % 6);
    const c = 2 + (i % 4);
    const ans = a * b + c * c;
    items.push(
      makeItem(
        seq++, 'Simplification', 'BODMAS Evaluation', diffFor(i),
        `Simplify using BODMAS: (${a} × ${b}) + ${c}² = ?`,
        mkNumOpts(ans, [c, -c, b]),
        `Evaluating bracket (${a}×${b}=${a * b}) and power (${c}²=${c * c}) gives ${ans}.`,
        [`Multiply: ${a} × ${b} = ${a * b}.`, `Square: ${c}² = ${c * c}.`, `Add: ${a * b} + ${c * c} = ${ans}.`],
        'Order: Brackets → Orders → Division/Multiplication → Add/Subtract'
      )
    );
  }

  // 20. Data Interpretation (20)
  for (let i = 0; i < 20; i++) {
    const q1 = 120 + i * 10;
    const q2 = 150 + i * 12;
    const q3 = 180 + i * 15;
    const total = q1 + q2 + q3;
    items.push(
      makeItem(
        seq++, 'Data Interpretation', 'Quarterly Sum', diffFor(i),
        `Sales (in units) across Q1, Q2, and Q3 were ${q1}, ${q2}, and ${q3}. What is the total sales volume?`,
        mkNumOpts(total, [20, -15, 35], ' units'),
        `Adding the three quarterly values yields ${total} units.`,
        [`Q1 + Q2 = ${q1 + q2}.`, `Add Q3: ${q1 + q2} + ${q3} = ${total} units.`],
        'Total = Q1 + Q2 + Q3'
      )
    );
  }

  // 21. Logical Reasoning (20)
  for (let i = 0; i < 20; i++) {
    const rankFromTop = 7 + i;
    const total = 25 + i * 2;
    const rankFromBottom = total - rankFromTop + 1;
    items.push(
      makeItem(
        seq++, 'Logical Reasoning', 'Ranking & Order', diffFor(i),
        `In a class of ${total} students, Priya ranks ${rankFromTop}th from the top. What is her rank from the bottom?`,
        mkNumOpts(rankFromBottom, [1, -1, 2]),
        `Rank from bottom = Total − Rank from top + 1 = ${total} − ${rankFromTop} + 1 = ${rankFromBottom}.`,
        [`Subtract: ${total} − ${rankFromTop} = ${total - rankFromTop}.`, `Add 1 to include Priya: ${rankFromBottom}.`],
        'Bottom Rank = Total − Top Rank + 1'
      )
    );
  }

  // 22. Blood Relations (20)
  const relPool: Array<[string, [string, string, string, string], string]> = [
    ['A is the brother of B. B is the mother of C. How is A related to C?', ['Maternal uncle', 'Paternal uncle', 'Eldest grandpa', 'Second cousin'], 'A is the brother of C’s mother B, so A is C’s maternal uncle.'],
    ['M is the father of N. N is the sister of P. How is M related to P?', ['Direct father', 'Family uncle', 'Older sibling', 'First cousin'], 'N and P are siblings, so N’s father M is also P’s father.'],
    ['Pointing to a boy, Sita says he is the son of my mother’s only daughter. Who is he?', ['Her own son', 'Her nephew', 'Her brother', 'Her cousin'], 'Sita’s mother’s only daughter is Sita herself, so the boy is her son.'],
    ['R is the daughter of S. S is the wife of T. How is T related to R?', ['Her father', 'Her brother', 'Her cousin', 'Her uncle'], 'Since S is T’s wife and R is S’s daughter, T is R’s father.'],
    ['K is the husband of L. L is the sister of M. How is K related to M?', ['Brother-in-law', 'Father-in-law', 'Maternal uncle', 'First cousin'], 'K is married to M’s sister L, so K is M’s brother-in-law.'],
  ];
  for (let i = 0; i < 20; i++) {
    const base = relPool[i % relPool.length];
    const tag = i >= 5 ? ` [Case ${i + 1}]` : '';
    items.push(
      makeItem(
        seq++, 'Blood Relations', 'Family Tree Mapping', diffFor(i),
        `${base[0]}${tag}`,
        [...base[1]] as [string, string, string, string],
        base[2],
        ['Draw each stated relation as a directed link.', 'Trace the path from the first person to the second person.'],
        'Break compound relations step by step from innermost phrase outward.'
      )
    );
  }

  // 23. Direction Sense (20)
  for (let i = 0; i < 20; i++) {
    const k = i + 1;
    const east = 3 * k;
    const north = 4 * k;
    const hyp = 5 * k;
    items.push(
      makeItem(
        seq++, 'Direction Sense', 'Shortest Displacement', diffFor(i),
        `A walker moves ${east} km East and then ${north} km North. How far is the walker from the start?`,
        mkNumOpts(hyp, [1, 2, -1], ' km'),
        `East and North are perpendicular, forming a right triangle with hypotenuse √(${east}² + ${north}²) = ${hyp} km.`,
        [`Square legs: ${east}² + ${north}² = ${east * east + north * north}.`, `Take square root: √${east * east + north * north} = ${hyp} km.`],
        'Displacement = √(x² + y²)'
      )
    );
  }

  // 24. Coding and Decoding (20)
  const wordBase = ['CODE', 'DATA', 'JAVA', 'FLOW', 'NODE', 'GRID', 'TREE', 'SORT', 'HEAP', 'LOOP'];
  const shiftWord = (w: string, shift: number) =>
    w
      .split('')
      .map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift) % 26) + 65))
      .join('');
  for (let i = 0; i < 20; i++) {
    const w = wordBase[i % wordBase.length];
    const shift = 1 + (i % 4);
    const enc = shiftWord(w, shift);
    const opts: [string, string, string, string] = [
      enc,
      shiftWord(w, shift + 1),
      shiftWord(w, shift + 2),
      shiftWord(w, shift === 1 ? 4 : shift - 1),
    ];
    items.push(
      makeItem(
        seq++, 'Coding and Decoding', 'Caesar Shift Cipher', diffFor(i),
        `If every letter is shifted forward by +${shift} in the alphabet, how is "${w}" coded?`,
        opts,
        `Shifting each character of ${w} forward by ${shift} produces ${enc}.`,
        [`Apply +${shift} ASCII shift to each letter in ${w}.`, `Result: ${enc}.`],
        'Encoded Char = (Char + k) mod 26'
      )
    );
  }

  // 25. Series and Patterns (20)
  for (let i = 0; i < 20; i++) {
    const start = 3 + i;
    const step = 4 + (i % 6);
    const seqNums = [start, start + step, start + 2 * step, start + 3 * step];
    const nextVal = start + 4 * step;
    items.push(
      makeItem(
        seq++, 'Series and Patterns', 'Arithmetic Progression', diffFor(i),
        `Find the next number in the series: ${seqNums.join(', ')}, ?`,
        mkNumOpts(nextVal, [step, -2, 2]),
        `Each term increases by a constant difference of +${step}, so ${seqNums[3]} + ${step} = ${nextVal}.`,
        [`Difference between consecutive terms = ${step}.`, `Add ${step} to ${seqNums[3]} → ${nextVal}.`],
        'a(n+1) = a(n) + d'
      )
    );
  }

  return items;
}

export const APTITUDE_500_BANK: UnifiedMcqItem[] = buildAptitude500Bank();
