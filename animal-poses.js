import { lifeStage, satisfaction } from './game.js';

const poseNames = ['alert', 'curious', 'resting', 'withdrawn'];
const species = ['fox', 'meerkat', 'lion'];

const posePath = (kind, pose) => './assets/' + kind + '-pose-' + pose + '.webp';

export const animalPoseAssets = species.flatMap(kind => poseNames.map(pose => posePath(kind, pose)));

function noise(value) {
  let bits = value | 0;
  bits = Math.imul(bits ^ (bits >>> 16), 0x7feb352d);
  bits = Math.imul(bits ^ (bits >>> 15), 0x846ca68b);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
}

function animalMood(zoo, animal) {
  const welfare = satisfaction(zoo, animal)?.total ?? 75;
  const condition = zoo.pens.find(pen => pen.id === animal.pen)?.condition ?? 100;
  return Math.max(0, Math.min(1, (welfare * .68 + condition * .32 - 35) / 65));
}

function choosePose(zoo, animal, now, reducedMotion) {
  const id = animal.id;
  const period = (17 + Math.floor(noise(id) * 10)) * 1_000;
  const phase = Math.floor(noise(id + 97) * period);
  const step = reducedMotion ? 0 : Math.floor((now + phase) / period);
  const pick = noise(Math.imul(id, 8191) + step);
  const mood = animalMood(zoo, animal);
  const alert = .10 + mood * .23;
  const curious = .12 + mood * .19;
  const withdrawn = .47 - mood * .43;
  if (pick < alert) return 'alert';
  if (pick < alert + curious) return 'curious';
  if (pick >= 1 - withdrawn) return 'withdrawn';
  return 'resting';
}

export function selectAnimalPoses(zoo, animals, now = Date.now(), { reducedMotion = false } = {}) {
  const youngster = animals.find(animal => lifeStage(zoo, animal) === 'Jungtier');
  const companion = youngster && (animals.find(animal => lifeStage(zoo, animal) !== 'Jungtier') ??
    animals.find(animal => animal !== youngster));
  const visible = youngster ? [companion, youngster].filter(Boolean) : animals.slice(0, 2);
  return visible.map(animal => {
    const pose = choosePose(zoo, animal, now, reducedMotion);
    return { animal, pose, path: posePath(animal.kind, pose), young: lifeStage(zoo, animal) === 'Jungtier' };
  });
}
