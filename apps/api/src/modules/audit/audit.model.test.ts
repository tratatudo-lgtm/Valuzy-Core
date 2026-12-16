import { describe,expect,it } from 'vitest';
import { canReadAudit,pageResult,PAGE_SIZE } from './audit.model';

describe('auditoria',()=>{
  it('limita o painel a programadores e administradores',()=>{
    expect(canReadAudit('developer')).toBe(true);
    expect(canReadAudit('admin')).toBe(true);
    for(const role of ['owner','commercial','technician','finance'] as const)expect(canReadAudit(role)).toBe(false);
  });
  it('usa cursor estável sem expor resultados fora da página',()=>{
    const rows=Array.from({length:PAGE_SIZE+1},(_,i)=>({id:String(100-i)}));
    const page=pageResult(rows);
    expect(page.events).toHaveLength(PAGE_SIZE);
    expect(page.nextCursor).toBe('76');
  });
  it('termina paginação quando não há mais registos',()=>{
    expect(pageResult([{id:'1'}])).toEqual({events:[{id:'1'}],nextCursor:null});
  });
});
