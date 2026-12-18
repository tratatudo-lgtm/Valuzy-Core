import { describe,expect,it } from 'vitest';
import { allowed,effectivePermissions,MODULES } from './permissions.model';

describe('permissões efetivas',()=>{
  it('nega todos os módulos sem atribuição',()=>{
    const matrix=effectivePermissions('commercial',[]);
    expect(matrix).toHaveLength(MODULES.length);
    expect(matrix.every(p=>!p.view&&!p.create&&!p.edit&&!p.approve)).toBe(true);
  });
  it('mantém acesso integral dos perfis superiores',()=>{
    for(const role of ['developer','admin','owner'] as const)
      expect(effectivePermissions(role,[]).every(p=>p.view&&p.create&&p.edit&&p.approve)).toBe(true);
  });
  it('restringe a ação ao módulo autorizado',()=>{
    const matrix=effectivePermissions('technician',[{module:'work_orders',view:true,create:false,edit:true,approve:false}]);
    expect(allowed(matrix,'work_orders','edit')).toBe(true);
    expect(allowed(matrix,'work_orders','approve')).toBe(false);
    expect(allowed(matrix,'clients','view')).toBe(false);
  });
  it('não permite edição sem visualização',()=>{
    const matrix=effectivePermissions('finance',[{module:'invoices',view:false,create:true,edit:true,approve:true}]);
    expect(allowed(matrix,'invoices','edit')).toBe(false);
  });
});
