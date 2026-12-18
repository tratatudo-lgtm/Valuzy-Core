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

describe('condições comerciais',()=>{
 it('mantém zeros, localidades e observações',()=>{
   const extra={clientNumber:'0003',city:'Gandra',postalCity:'Valença',zone:'Minho',paymentTerms:'30 Dias',notes:'Linha 1\nLinha 2'};
   expect(clientInput.parse({...base,...extra})).toMatchObject(extra);
 });
 it('aceita vírgula decimal e zero',()=>{
   expect(clientInput.parse({...base,discount:'12,50'}).discount).toBe('12.50');
   expect(clientInput.parse({...base,discount:'0'}).discount).toBe('0');
 });
 it('rejeita descontos inválidos',()=>{
   for(const discount of ['-2','101','0.001','100,01'])expect(clientInput.safeParse({...base,discount}).success).toBe(false);
 });
 it('limita as observações',()=>expect(clientInput.safeParse({...base,notes:'a'.repeat(4001)}).success).toBe(false));
});

it('conserva os opcionais omitidos como null após a atualização do Zod',()=>{
 expect(clientInput.parse(base)).toMatchObject({clientNumber:null,postalCity:null,zone:null,paymentTerms:null,notes:null,discount:null});
});
it('mantém a edição completa obrigatória e normaliza os campos vazios',()=>{
 expect(clientUpdate.safeParse({data:base,version:1}).success).toBe(false);
 const data={...base,clientNumber:'',postalCity:'',zone:'',paymentTerms:'',notes:'',discount:''};
 expect(clientUpdate.parse({data,version:1}).data).toMatchObject({clientNumber:null,postalCity:null,discount:null});
 expect(clientUpdate.safeParse({data:{...data,unexpected:'x'},version:1}).success).toBe(false);
});
