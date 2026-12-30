// Charge les données de la ville depuis le disque pour le serveur
import fs from 'fs';import {charger} from '../public/js/ville.js';
const D=new URL('../public/data/',import.meta.url);charger(JSON.parse(fs.readFileSync(new URL('city.json',D))),new Uint8Array(fs.readFileSync(new URL('city.bin',D))));
export * from '../public/js/ville.js';
