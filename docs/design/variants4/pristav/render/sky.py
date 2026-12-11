import bpy,numpy as np
from PIL import Image
S='/private/tmp/claude-501/s/589985524449/scratchpad/pristav/'
im=bpy.data.images.load(S+'dl/ph/kloofendal_48d_partly_cloudy_puresky/kloofendal_48d_partly_cloudy_puresky.hdr')
w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1,:,:3].copy()
# crop for the backdrop, horizon at the bottom
def crop(u0,u1,rows):
    c=a[h//2-rows:h//2,int(u0*w):int(u1*w)].copy()
    c=c/(1+c*.55); c=np.clip(c*1.42,0,1)**(1/2.2)
    v=np.linspace(1,0,rows)[:,None,None]                      # 1 up, 0 horizon
    L=c.mean(-1,keepdims=True); sat=np.clip((c[...,2:]-c[...,:1])*3,0,1)
    azure=np.array([.36,.70,.98])*(1-v)*1+np.array([.16,.50,.93])*v
    sky=azure*(.72+.5*L)
    c=c*(1-sat)+(c*.35+sky*.65)*sat
    warm=np.exp(-(1-(1-v))*9)
    c=1-(1-c)*(1-warm*np.array([.62,.46,.26])*.9)
    return np.clip(c,0,1)
c=crop(.30,.74,760); Image.fromarray((c*255).astype(np.uint8)).save(S+'sky_bg.png'); print(c.shape)
small=a.reshape(h//4,4,w//4,4,3).mean((1,3))
o=bpy.data.images.new('e',w//4,h//4,float_buffer=True); b=np.ones((h//4,w//4,4),np.float32); b[...,:3]=small[::-1]; o.pixels.foreach_set(b.ravel()); o.filepath_raw=S+'env.hdr'; o.file_format='HDR'; o.save()
