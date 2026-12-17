import {it,expect} from 'vitest';
import {profile} from './model';
const data={name:'Teste',trade:'',country:'PT',nif:'',address:'',city:'',postal:'',email:'',phone:'',
  rates:['5,50'],units:['m²'],quote:'orc',work:'OT',notes:'',logo:''};
it('normaliza taxas e séries',()=>expect(profile.parse(data)).toMatchObject({rates:['5.5'],quote:'ORC'}));
it.each([{rates:['101']},{rates:['5','5,00']},{units:['m','M']},{work:'ORC'},{nif:'ABC'},{logo:'https://example.com'}])
  ('recusa valores inválidos %j',change=>expect(profile.safeParse({...data,...change}).success).toBe(false));
