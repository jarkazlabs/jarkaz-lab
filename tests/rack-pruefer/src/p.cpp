#include <rack.hpp>
#include <cstdio>
#include <thread>
using namespace rack; Plugin* pluginInstance;
struct P:Module{ std::atomic<int> an{0}; long n=0; double e=-1,l=0; int z=0; float vor=0,mx=0; std::atomic<float> gate{0},voct{0},sr{0}; std::thread t; std::atomic<bool> ende{false};
 P(){config(0,1,2,0);} ~P(){ende=true;if(t.joinable())t.join();}
 void onAdd() override{ Context*c=contextGet(); t=std::thread([this,c]{contextSet(c); auto w=[&](int ms){for(int i=0;i<ms/20&&!ende;i++)std::this_thread::sleep_for(std::chrono::milliseconds(20));}; FILE*f=fopen("/tmp/pruefer.txt","w");
  auto miss=[&](const char*was){ w(300); an=0; n=0;z=0;e=-1;mx=0; an=1; w(1500); an=0; w(40); fprintf(f,"%-34s sr %6.0f  freq %8.3f Hz  Spitze %.4f V\n",was,sr.load(),z?z*(double)sr/(l-e):0.,mx);fflush(f);};
  w(800); Engine* E=c->engine; int64_t mid=-1; for(auto i:E->getModuleIds()) if(E->getModule(i)->model->slug=="JarkazDrift01") mid=i;
  if(mid<0){ miss("Patch laeuft"); fclose(f); return; }
  miss("Gate aus"); gate=10; miss("Gate an, 0 V"); voct=1; miss("Gate an, +1 V"); voct=0; for(float r:{48000.f,96000.f}){settings::sampleRate=r;E->setSuggestedSampleRate(0); miss("nach Wechsel der Abtastrate");} settings::sampleRate=44100; 
  Module*m=E->getModule(mid); m->params[0].setValue(.8f); json_t*j=E->moduleToJson(m); m->params[0].setValue(.1f); E->resetModule(m); fprintf(f,"Reset: Grundton-Regler %.4f (Start 0.4000)\n",m->params[0].getValue()); E->moduleFromJson(m,j); fprintf(f,"Speichern und Laden: Regler %.4f (gesichert 0.8000), data %s\n",m->params[0].getValue(),json_dumps(json_object_get(j,"data"),0)); json_decref(j); gate=0; miss("Gate wieder aus"); fclose(f);}); }
 typedef engine::Engine Engine;
 void process(const ProcessArgs& a) override { sr=a.sampleRate; outputs[0].setVoltage(gate); outputs[1].setVoltage(voct); if(!an)return; float y=inputs[0].getVoltage(); mx=std::fmax(mx,std::fabs(y)); if(vor<0&&y>=0){double q=n-1+vor/(vor-y); if(e<0)e=q; else z++; l=q;} vor=y;n++; }};
struct W:ModuleWidget{W(P*m){setModule(m);box.size=Vec(60,380);addInput(createInput<app::SvgPort>(Vec(5,50),m,0));addOutput(createOutput<app::SvgPort>(Vec(5,100),m,0));addOutput(createOutput<app::SvgPort>(Vec(5,150),m,1));}};
void init(Plugin*p){pluginInstance=p;p->addModel(createModel<P,W>("P"));}
