import {buildSemanticAtlas} from './build-semantic-atlas.mjs';
import {buildMeaning} from './build-meaning.mjs';
import {buildNisaStudy} from './build-nisa-study.mjs';
import {buildSurahStudies} from './build-surah-studies.mjs';
await buildSemanticAtlas();
await buildMeaning();
await buildNisaStudy();
await buildSurahStudies();
