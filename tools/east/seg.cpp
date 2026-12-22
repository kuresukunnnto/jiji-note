#include <cstdio>
#include <vector>
#include <unordered_map>
#include <algorithm>
#include <queue>
#include <cstdint>
using namespace std;int W,H;
int main(int c,char**v){W=atoi(v[1]);H=atoi(v[2]);double TH=atof(v[3]);size_t N=(size_t)W*H;vector<int>s(N);vector<unsigned char>lg(N);FILE*f=fopen("sig.i32","rb");fread(s.data(),4,N,f);fclose(f);f=fopen("land.u8","rb");fread(lg.data(),1,N,f);fclose(f);
 vector<int>L(N,-1);vector<int>sg;vector<double>ar;vector<int>la;vector<int>st;
 for(size_t i=0;i<N;i++)if(s[i]>=0&&L[i]<0){int k=sg.size();sg.push_back(s[i]);ar.push_back(0);la.push_back(0);st.push_back(i);L[i]=k;while(st.size()){int p=st.back();st.pop_back();ar[k]++;la[k]+=lg[p];int x=p%W,y=p/W;auto t=[&](int q){if(s[q]==sg[k]&&L[q]<0){L[q]=k;st.push_back(q);}};if(x)t(p-1);if(x<W-1)t(p+1);if(y)t(p-W);if(y<H-1)t(p+W);}}
 int n=sg.size();vector<unordered_map<int,int>>ad(n);vector<double>per(n,0);
 auto E=[&](int a,int b){if(a==b)return;if(a>=0)per[a]++;if(b>=0)per[b]++;if(a>=0&&b>=0){ad[a][b]++;ad[b][a]++;}};
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){int a=L[(size_t)y*W+x];if(x<W-1)E(a,L[(size_t)y*W+x+1]);if(y<H-1)E(a,L[(size_t)(y+1)*W+x]);}
 vector<int>par(n),rep(n);vector<double>ra(n);for(int i=0;i<n;i++){par[i]=rep[i]=i;ra[i]=la[i];}
 auto fd=[&](int x){while(par[x]!=x){par[x]=par[par[x]];x=par[x];}return x;};
 typedef pair<double,int>P;priority_queue<P,vector<P>,greater<P>>q;auto bad=[&](int g){return la[g]<TH||(la[g]<4000&&2*ar[g]/per[g]<2.4);};
 for(int i=0;i<n;i++)if(bad(i))q.push({ar[i],i});int mg=0;
 while(q.size()){auto[a,g]=q.top();q.pop();if(par[g]!=g||ar[g]!=a||!bad(g)||ad[g].empty())continue;int b=-1,bw=0;for(auto&e:ad[g])if(e.second>bw||(e.second==bw&&e.first<b)){bw=e.second;b=e.first;}
  par[g]=b;mg++;ar[b]+=ar[g];la[b]+=la[g];per[b]+=per[g]-2*bw;if(ra[g]>ra[b]){ra[b]=ra[g];rep[b]=rep[g];}
  for(auto&e:ad[g]){int o=e.first;ad[o].erase(g);if(o==b)continue;ad[o][b]+=e.second;ad[b][o]+=e.second;}ad[g].clear();if(bad(b))q.push({ar[b],b});}
 vector<int>id(n,-1);int m=0;for(int i=0;i<n;i++)if(par[i]==i)id[i]=m++;
 // 代表の画素（署名が代表と同じ、内側に近いところ）
 vector<int>rp(m,-1);vector<int>cn(m,0);
 for(size_t i=0;i<N;i++)if(L[i]>=0){int r=fd(L[i]);if(rep[r]==L[i]){int k=id[r];cn[k]++;if(lg[i]&&(rp[k]<0||(cn[k]%7==0&&cn[k]<ar[r]/2)))rp[k]=i;else if(rp[k]<0)rp[k]=i;}}
 for(size_t i=0;i<N;i++)if(L[i]>=0)L[i]=id[fd(L[i])];
 fprintf(stderr,"comps %d merged %d groups %d\n",n,mg,m);
 f=fopen("grp.bin","wb");fwrite(&m,4,1,f);for(int i=0,k=0;i<n;i++)if(par[i]==i){int z[3]={sg[rep[i]],(int)la[i],rp[k++]};fwrite(z,4,3,f);}fclose(f);
 f=fopen("lab.i32","wb");fwrite(L.data(),4,N,f);fclose(f);
 // 境界線をたどる。頂点(x,y) 0..W,0..H
 int VW=W+1,VH=H+1;auto lab=[&](int x,int y){return x<0||y<0||x>=W||y>=H?-1:L[(size_t)y*W+x];};
 // 辺: 0=右,1=下,2=左,3=上
 auto ed=[&](int x,int y,int d){if(d==0)return x<W&&lab(x,y-1)!=lab(x,y);if(d==1)return y<H&&lab(x-1,y)!=lab(x,y);if(d==2)return x>0&&lab(x-1,y-1)!=lab(x-1,y);return y>0&&lab(x-1,y-1)!=lab(x,y-1);};
 auto deg=[&](int x,int y){int k=0;for(int d=0;d<4;d++)k+=ed(x,y,d);return k;};
 auto node=[&](int x,int y){int k=deg(x,y);if(k==0)return false;if(k!=2)return true;if(x==0&&ed(x,y,0))return true;return false;};
 vector<unsigned char>us((size_t)VW*VH,0);int dx[4]={1,0,-1,0},dy[4]={0,1,0,-1};
 f=fopen("arcs.bin","wb");int na=0;long np=0;
 auto walk=[&](int x,int y,int d){vector<int>p;p.push_back(x);p.push_back(y);int a,b; // 進行方向の左=a? 画面座標(y下向き): 右進行なら上側=lab(x,y-1)
  if(d==0){a=lab(x,y-1);b=lab(x,y);}else if(d==1){a=lab(x,y);b=lab(x-1,y);}else if(d==2){a=lab(x-1,y);b=lab(x-1,y-1);}else{a=lab(x-1,y-1);b=lab(x,y-1);}
  int sx=x,sy=y;for(;;){us[(size_t)y*VW+x]|=1<<d;x+=dx[d];y+=dy[d];us[(size_t)y*VW+x]|=1<<((d+2)&3);p.push_back(x);p.push_back(y);if(node(x,y)||(x==sx&&y==sy))break;int nd=-1;for(int e=0;e<4;e++)if(e!=((d+2)&3)&&ed(x,y,e)){nd=e;break;}if(nd<0)break;d=nd;}
  int h[3]={a,b,(int)p.size()/2};fwrite(h,4,3,f);fwrite(p.data(),4,p.size(),f);na++;np+=h[2];};
 for(int pass=0;pass<2;pass++)for(int y=0;y<VH;y++)for(int x=0;x<VW;x++){if(pass==0&&!node(x,y))continue;for(int d=0;d<4;d++)if(ed(x,y,d)&&!(us[(size_t)y*VW+x]>>d&1))walk(x,y,d);}
 fclose(f);fprintf(stderr,"arcs %d pts %ld\n",na,np);}
