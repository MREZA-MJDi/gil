const field=(name,label,type='text',extra={})=>({name,label,type,...extra});
const required={required:true}; const n=(name,label,min=0,step='1')=>field(name,label,'number',{required:true,min,step});
export const schemas={
 product:{title:'محصول',fields:[field('name','نام محصول','text',required),field('category','دسته‌بندی','select',{source:'categories',required:true}),n('price','قیمت فروش (تومان)'),field('description','توضیحات','textarea'),field('image','تصویر محصول','file'),field('available','موجود و قابل فروش','checkbox')]},
 category:{title:'دسته‌بندی',fields:[field('name','نام دسته','text',required)]},
 ingredient:{title:'ماده اولیه',fields:[field('name','نام ماده','text',required),field('unit','واحد','select',{options:['کیلو','گرم','لیتر','میلی‌لیتر','عدد','بسته'],required:true}),field('use_unit','واحد مصرف (مثلاً قاشق)','text'),n('use_ratio','تعداد واحد مصرف در یک واحد انبار',0.001,'any'),n('quantity','موجودی',0,'any'),n('minimum','حداقل هشدار',0,'any'),n('cost','قیمت واحد (تومان)')]},
 movement:{title:'گردش انبار',fields:[field('ingredient','ماده اولیه','select',{source:'ingredients',required:true}),field('direction','نوع گردش','select',{options:['ورود','خروج'],required:true}),n('quantity','مقدار',0.000001,'any'),field('note','علت / توضیحات','textarea',required)]},
 table:{title:'میز',fields:[field('name','نام میز','text',required),field('image','تصویر میز','file'),n('capacity','ظرفیت',1),field('shape','شکل','select',{options:['گرد','مربع','بلند'],required:true}),field('zone','بخش سالن')]},
 reservation:{title:'رزرو',fields:[field('customer','نام مشتری','text',required),field('phone','شماره تماس','tel',required),field('table','میز','select',{source:'tables',required:true}),field('date','تاریخ','date',required),field('time','ساعت','time',required),n('guests','تعداد نفرات',1),n('duration','مدت (دقیقه)',30),field('note','توضیحات','textarea')]},
 recipe:{title:'رسپی',fields:[field('product','محصول','select',{source:'products',required:true}),field('lines','مواد مصرفی','recipe')]},
};
