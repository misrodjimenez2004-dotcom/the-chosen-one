// Indexed sprite layers. Each row represents one native pixel.
export const ink = '#1a1227'
const common = {
  '#': ink,
  '1': '#773446',
  '2': '#bc5350',
  '3': '#eb8553',
  '4': '#ffb66d',
  '5': '#ffdd97',
  '6': '#fff2cb',
  w: '#fffefa',
  g: '#f59122',
  G: '#ffda39',
  Y: '#fff690',
  d: '#28203b',
  e: '#403653',
  f: '#67506a',
}
export const palettes = [
  {
    ...common,
    a: '#591830',
    b: '#a52033',
    c: '#e43729',
    h: '#ff6530',
    l: '#ffae44',
    i: '#ff4a20',
    j: '#9f261c',
  },
  {
    ...common,
    a: '#1b285e',
    b: '#284ac1',
    c: '#248bfa',
    h: '#5adfff',
    l: '#cafbff',
    i: '#13caff',
    j: '#1859ac',
  },
]
export const hair = [
  `
             ##     #
        #   #ch#   #h#
       #c# #chlh###ch#   #
    #  #hc#chhllhhchc# ##h#
    #h##chhhllhhchhhc##ch#
    #hchhhhhhchchhhcchhh#  #
  # #chhchhccccchccchhc###h#
  #hcchhccbcchccbccccchhhh#
   #chcccbchhcbbccbbccccc#
  ##cccbbchcbbcbbbcbbbbcc##
 #ccbcbbbcbbbaabbaabbaaabcc#
  #cbbbaaa##ggGGGGGGGGgg###
   #ba##ggGGYYYYYGGGGGGGGg#
  #ba#gGGGGGggggggaaagggg##
 #bb#gGgggaabbbaa#3#bc#3#b#
  #a#gaabbccbaa#34# #cc#4##
  ###abbcbaaa#34##   #b# #
    #abbba#  #34      ##
    #ab#a#
     ##
`,
  `
            #      ##
           #w#    #w#
       #  #wwl#  #ww#  ##
       #w##wwww##wwl# #w#
    #  #wwwlwwwwwlwwl#ww#
    #w##wwwwlwwwwllwwwwl#  #
   ##lwwwlwwwlwwllwwwwlll##w#
  #wwllwwwllwwlllllwllllwwl#
   #wwllwwllllhlllllllhllh#
  ##lllhlwlllhlllhlllhlllh##
 #wwllhlllllhllwhhllhlhlllw#
  #llhhlllhhlwwlhlllhlhlhl#
   #hhllhhhllwlhhllhllh#hh#
  #lhhlhhchlllhhhlhhllh#chh#
 #lhh#hhchllhchlhhc#hlh# #h#
  #h#chchlhh#hlhh#34#hh#  ##
   ##hc#lhc#3#hc#    #c#
    #c#hhc#  ##h#     ##
    ###hc#     ##
      #c#
       #
`,
]
export const face = `
     ####################
    #aa122233344444444445#
    #a1233444555555555555#
    #a1234455555555555555#
   ###1334455555555555555#
  #435#234455555555555555#
  #421#3445###555555555###
  #432#3445555####555##55#
   #33#34455www###555w##5#
    ##234455www#w#555w#w5#
     #234455www#i#555w#i5#
      #23445555jj455545j5#
       #2344455555553555#
        ##33445555###55#
          ##3344555555#
            ##########
`
export const torso = `
    ###########
   #aahhc55#hhc#
  #abchhc4#hhcb#
  #bchhcc#hhccb#
  #bchcc#hhccbba#
  #bccb#hcccbbba#
  #abb#ccbbbaaaa#
   #aaabbaaaggg#
  ##ggggGGGYYGg#
 #ba#ggggggggg##
 #bb#aabb#bbbba#
 #ba#abb##cbbbba#
 ###abbb##ccbbba#
   ##############
`
export const fist = `
   #####
  #45555#
 #355545#
 #344343#
 #23333#
  #122#
   ###
`
export const shoe = `
 #######
 #deeeed#
 #dgGGgg##
 #ddddddef#
#deeddddde#
#ddddddddd#
#333444444#
 #########
`
