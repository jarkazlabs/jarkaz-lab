import json,math,subprocess,os,shutil,sys
info=[("g",27.5,880,110,1),("l",0,1,.35,0),("v",0,50,7,0),("f",0,1,.6,0),("d",0,30,6,0),("t",.02,2,.12,1),("fi",60,12000,1400,1),("r",0,.9,.2,0)]
def r(i,w=None):
    _,a,b,s,lg=info[i];w=s if w is None else w
    return math.log2(w/a)/math.log2(b/a) if lg else (w-a)/(b-a)
def drift(id,x,ton,over={}):
    v=[r(i,over.get(i)) for i in range(8)]+[ton,1,over.get('o2',1),over.get('o3',1),0]
    return {"id":id,"plugin":"JarkazLab","model":"JarkazDrift01","version":"2.0.0","params":[{"id":i,"value":w} for i,w in enumerate(v)],"data":{"klangkern":1},"pos":[x,0]}
def cable(id,a,ao,b,bi,c="#d9dc32"): return {"id":id,"outputModuleId":a,"outputId":ao,"inputModuleId":b,"inputId":bi,"color":c}
def save(p,mods,cables):
    d='/tmp/pk';shutil.rmtree(d,1);os.makedirs(d);json.dump({"version":"2.6.6","zoom":1.0,"gridOffset":[0.0,0.0],"modules":mods,"cables":cables,"masterModuleId":-1},open(d+'/patch.json','w'),indent=1)
    subprocess.check_call(f"tar -C {d} -c patch.json | zstd -q -f -o {p}",shell=True)
if __name__=='__main__':
    # Testpatch: eine Stimme, Sinus, ohne Drift
    save('/tmp/test.vcv',[drift(1,0,0,{2:0,3:0,4:0,'o2':0,'o3':0}),{"id":2,"plugin":"Pruefer","model":"P","version":"2.0.0","params":[],"pos":[20,0]}],[cable(1,1,1,2,0),cable(2,2,0,1,1),cable(3,2,1,1,0)])
    audio=lambda i,x:{"id":i,"plugin":"Core","model":"AudioInterface2","version":"2.6.6","params":[{"id":0,"value":0.2}],"pos":[x,0]}
    save(sys.argv[1],[drift(1,0,1),audio(2,16)],[cable(1,1,1,2,0,"#e0501f"),cable(2,1,1,2,1,"#e0501f")])
