import {generateDetail} from './generateDetail';

const {place, transfer} = generateDetail(self.name);
self.postMessage(place, {transfer});
