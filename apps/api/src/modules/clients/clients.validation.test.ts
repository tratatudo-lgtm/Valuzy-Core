import { describe,expect,it } from 'vitest';
import { clientInput,clientUpdate,clientFilters } from './clients.validation';
const base={name:'Cliente de teste',kind:'person',nif:'',email:'',phone:'',address:'',postalCode:'',city:'',country:'PT',origin:'other'};
describe('fichas de clientes',()=>{
 it('aceita dados mínimos e normaliza opcionais',()=>expect(clientInput.parse(base).nif).toBeNull());
 it('rejeita NIF português incompleto',()=>expect(clientInput.safeParse({...base,nif:'123'}).success).toBe(false));
 it('aceita identificação estrangeira',()=>expect(clientInput.parse({...base,country:'es',nif:'a1234567z'}).nif).toBe('A1234567Z'));
 it('impede campos de autoria manipulados',()=>expect(clientInput.safeParse({...base,created_by:'other'}).success).toBe(false));
 it('exige versão para prevenir perda de alterações',()=>expect(clientUpdate.safeParse({data:base}).success).toBe(false));
 it('rejeita páginas inválidas',()=>expect(clientFilters.safeParse({page:'0'}).success).toBe(false));
});
