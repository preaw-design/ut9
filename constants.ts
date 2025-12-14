import { LocationHierarchyNode } from './types';

// This is a simplified representation of the complex hierarchy described.
// In a full production app, this might be a graph database.
// We use a tree structure for the cascading selects.

export const LOCATION_HIERARCHY: LocationHierarchyNode[] = [
  {
    name: 'ประตู 1',
    type: 'GATE',
    children: [
      {
        name: 'ถนนหน้า ม.',
        type: 'ZONE',
        children: [
          {
            name: 'โซนเซเว่นหน้า ม.',
            type: 'SOI',
            children: [
              { name: 'ซอยติดรั้ว (มีฝั่งเดียว)', type: 'SIDE' },
              {
                name: 'ซอยกลาง',
                type: 'SIDE',
                children: [
                  { name: 'ฝั่งหอพักนัดดา', type: 'SIDE' },
                  { name: 'ฝั่งร้านทอรัสคาราโอเกะ', type: 'SIDE' }
                ]
              },
              {
                name: 'ซอยร้านพี่ฝ้ายไข่เจียว',
                type: 'SIDE',
                children: [
                  { name: 'ฝั่งร้านพี่ฝ้ายไข่เจียว', type: 'SIDE' },
                  { name: 'ฝั่งตรงข้ามร้านพี่ฝ้ายไข่เจียว', type: 'SIDE' }
                ]
              }
            ]
          }
        ]
      }
    ]
  },
  {
    name: 'ประตู 5 ถึง 6',
    type: 'GATE',
    children: [
      {
        name: 'ถนน 1 (จากประตู 5)',
        type: 'ZONE',
        children: [
          { name: 'ซอย NU Plaza', type: 'SOI' },
          { name: 'ซอยน้ำเพชรคอนโด', type: 'SOI' },
          {
            name: 'ซอยโลกีย์',
            type: 'SOI',
            children: [
              {
                name: 'ฝั่งประชาชื่น',
                type: 'SIDE',
                children: [{ name: 'ซอยแบล็คยาร์ด', type: 'SUB_SOI' }]
              },
              {
                name: 'ฝั่งปังการัญ',
                type: 'SIDE',
                children: [{ name: 'ซอยร้านโรงน้ำแข็งหลังเซเว่นคอนโด', type: 'SUB_SOI' }]
              }
            ]
          }
        ]
      },
      {
        name: 'ทางแยกเลี้ยวซ้าย (เลียบรั้วประตู 6)',
        type: 'ZONE',
        children: [
            {
                name: 'ซอย NU1',
                type: 'SOI',
                children: [{name: 'ฝั่งซ้าย', type: 'SIDE'}, {name: 'ฝั่งขวา', type: 'SIDE'}]
            },
            {
                name: 'ซอย NU2',
                type: 'SOI',
                children: [{name: 'ฝั่งซ้าย', type: 'SIDE'}, {name: 'ฝั่งขวา', type: 'SIDE'}]
            },
            {
                name: 'ซอย Pyland 1',
                type: 'SOI',
                children: [{name: 'ฝั่งซ้าย', type: 'SIDE'}, {name: 'ฝั่งขวา', type: 'SIDE'}]
            },
             {
                name: 'ซอย ว่อง',
                type: 'SOI',
                children: [{name: 'ฝั่งซ้าย', type: 'SIDE'}, {name: 'ฝั่งขวา', type: 'SIDE'}]
            },
            {
                name: 'ซอย ร้านเกมส์ประตู 6',
                type: 'SOI',
                children: [{name: 'ฝั่งซ้าย', type: 'SIDE'}, {name: 'ฝั่งขวา', type: 'SIDE'}, {name: 'ตึกหน้า', type: 'SIDE'}, {name: 'ส่งด้านหลังตึกหน้า', type: 'SIDE'}]
            }
        ]
      },
      {
        name: 'ทางแยกเลี้ยวขวา (หน้าฟินลี่แลนด์)',
        type: 'ZONE',
        children: [
          {
            name: 'ฝั่งซ้าย',
            type: 'SIDE',
            children: [
              {
                name: 'ซอยพันดาว',
                type: 'SOI',
                children: [
                    { name: 'ฝั่งร้านก๋วยเตี๋ยวโกฮะ', type: 'SIDE'},
                    { name: 'ฝั่งร้านกะเพราะถาด', type: 'SIDE'},
                    {
                        name: 'สุดซอย (ซอยเคียงมอ)',
                        type: 'SUB_SOI',
                        children: [
                             { name: 'ฝั่งร้านชาบูขุนช้าง', type: 'SIDE'},
                             {
                                name: 'ฝั่งร้านหมูกระทะเคียงมอ',
                                type: 'SIDE',
                                children: [
                                    {name: 'ซอยโฟมจ๋า', type: 'SUB_SOI', children: [{name: 'ฝั่งโฟมจ๋า', type: 'SIDE'}, {name: 'ฝั่งตรงข้าม', type: 'SIDE'}]},
                                    {name: 'ซอยลานอีสาน (ก๋วยเตี๋ยวกะลา)', type: 'SUB_SOI'},
                                    {name: 'ซอยคาร์แคร์', type: 'SUB_SOI'}
                                ]
                             }
                        ]
                    }
                ]
              },
              { name: 'ซอยโลตัส ประตู 5', type: 'SOI' }
            ]
          },
          {
            name: 'ฝั่งขวา',
            type: 'SIDE',
            children: [{ name: 'ซอยพรวลัยประตู 5', type: 'SOI' }]
          }
        ]
      }
    ]
  },
  {
    name: 'ประตู 4',
    type: 'GATE',
    children: [
      {
        name: 'ฝั่งขวา',
        type: 'ZONE',
        children: [
          {
            name: 'ซอยเลียบรั้วประตู 4',
            type: 'SOI',
            children: [
              { name: 'ซอยธิดารัตน์', type: 'SUB_SOI', children: [{name: 'ฝั่งซ้าย', type: 'SIDE'}, {name: 'ฝั่งขวา', type: 'SIDE'}, {name: 'สุดซอย', type: 'SIDE'}]},
              { name: 'ซอย TK Land', type: 'SUB_SOI', children: [{name: 'ฝั่งซ้าย', type: 'SIDE'}, {name: 'ฝั่งขวา', type: 'SIDE'}]},
              { name: 'โซนหอพักนริศา (สุดซอย)', type: 'SUB_SOI'}
            ]
          },
          { name: 'ซอยเฟื่องฟ้า', type: 'SOI', children: [{name: 'ฝั่งซ้าย', type: 'SIDE'}, {name: 'ฝั่งขวา', type: 'SIDE'}, {name: 'สุดซอย', type: 'SIDE'}] },
          { name: 'ซอยหลังบิ๊กซี', type: 'SOI' },
          { name: 'ซอยจันทร์สุริยา', type: 'SOI', children: [{name: 'ฝั่งซ้าย', type: 'SIDE'}, {name: 'ฝั่งขวา', type: 'SIDE'}] },
          { name: 'ซอย K Hall Condo', type: 'SOI', children: [{name: 'K Hall Condo (ทางเข้า)', type: 'SIDE'}, {name: 'เลี้ยวซ้าย', type: 'SIDE'}, {name: 'เลี้ยวขวา', type: 'SIDE'}] },
          { name: 'ซอยร้านวินวินช็อป', type: 'SOI', children: [{name: 'ฝั่งถนนใหญ่', type: 'SIDE'}, {name: 'ฝั่ง มน.', type: 'SIDE'}]}
        ]
      },
      {
        name: 'ฝั่งซ้าย',
        type: 'ZONE',
        children: [
          { name: 'ซอยหลังร้านเปรียว', type: 'SOI' },
          {
            name: 'ซอยกระบอกวิศวะฯ',
            type: 'SOI',
            children: [
                {
                    name: 'ฝั่งซ้าย',
                    type: 'SIDE',
                    children: [
                        { name: 'ซอยหลังร้านกัดจัง', type: 'SUB_SOI'},
                        { name: 'ซอยร้านซักผ้าปลาวาฬ', type: 'SUB_SOI', children: [{name: 'ฝั่งร้าน', type: 'SIDE'}, {name: 'ฝั่งตรงข้าม', type: 'SIDE'}]},
                        { name: 'โครงการแสงพรหมแลนด์ 2 (เครป/บุญชู/ทรีไดมอนด์)', type: 'SUB_SOI'}
                    ]
                },
                {
                    name: 'ฝั่งขวา',
                    type: 'SIDE',
                    children: [
                        { name: 'ซอยร้าน It\'s Time', type: 'SUB_SOI'},
                        { name: 'ซอยร้าน Pow', type: 'SUB_SOI'}
                    ]
                }
            ]
          },
           { name: 'ซอยหมี่เกี๊ยว', type: 'SOI', children: [{name: 'ฝั่งซ้าย', type: 'SIDE'}, {name: 'ฝั่งขวา', type: 'SIDE'}]}
        ]
      },
       { name: 'ถนนเลียบคลอง (สุดซอยประตู 4)', type: 'ZONE' }
    ]
  },
  {
    name: 'ประตู 3',
    type: 'GATE',
    children: [
      {
        name: 'ข้ามสะพาน',
        type: 'ZONE',
        children: [
          { name: 'โซนหอพักฝั่งหัวโค้ง (ตรงไป)', type: 'SIDE' },
          { name: 'ฝั่งซ้าย (พ้นโค้ง)', type: 'SIDE' },
          { name: 'ฝั่งขวา (พ้นโค้ง)', type: 'SIDE' }
        ]
      }
    ]
  },
   {
    name: 'ประตู 4-5',
    type: 'GATE',
    children: [
        {
            name: 'ซอยหลังร้านเคโระ',
            type: 'SOI',
            children: [
                { name: 'ซอยปะป๊า 20', type: 'SUB_SOI'},
                { name: 'ซอยหน้าป้ายแสงพรหมแลนด์', type: 'SUB_SOI'}
            ]
        },
        { name: 'ซอยข้าง 7-11 ประตู 4 (ฝั่งซ้าย)', type: 'SOI'},
        { name: 'ซอยข้าง 7-11 ประตู 4 (ฝั่งขวา)', type: 'SOI'}
    ]
   }
];

export const DAYS_OF_WEEK_TH = [
  { name: 'อาทิตย์', color: 'bg-red-500', text: 'text-red-600', border: 'border-red-500' },
  { name: 'จันทร์', color: 'bg-yellow-400', text: 'text-yellow-600', border: 'border-yellow-400' },
  { name: 'อังคาร', color: 'bg-pink-500', text: 'text-pink-600', border: 'border-pink-500' },
  { name: 'พุธ', color: 'bg-green-500', text: 'text-green-600', border: 'border-green-500' },
  { name: 'พฤหัสบดี', color: 'bg-orange-500', text: 'text-orange-600', border: 'border-orange-500' },
  { name: 'ศุกร์', color: 'bg-blue-500', text: 'text-blue-600', border: 'border-blue-500' },
  { name: 'เสาร์', color: 'bg-purple-500', text: 'text-purple-600', border: 'border-purple-500' },
];
