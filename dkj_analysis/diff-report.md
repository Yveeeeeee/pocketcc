# 口袋管家实测 cmd vs pocketcc 协议注册表

- pocketcc 注册表条目：**274**
- 本次实测到不同 cmd：**381**
- 注册表已覆盖：**106**
- 注册表缺失（补齐候选）：**275**
- 覆盖率：**27.8%**

## 缺失清单（按 cmd）

| cmd | name | 方向 | 次数 |
|---|---|---|---|
| 82 | LOGIN_OVER | req:send,resp | 16 |
| 128 | Get_BuildBoxesData | req:send,resp | 16 |
| 180 | BATCH_BUILD_ORDER | req:send,resp | 3 |
| 228 | GET_ARMY_EQUIP_GROUP | req:send,resp | 11 |
| 256 | ALLIANCE_COMMAND_V2_GET_LIST | req:sendPBV2,resp | 5 |
| 269 | ALLIANCE_COMMAND_V2_GET_BUBBLE | req:sendPBV2,resp | 16 |
| 303 | GET_DAILY_QUEST_REWARD | req:send,resp | 27 |
| 304 | GET_DAILY_QUEST_BOX_REWARD | req:send,resp | 9 |
| 312 | GET_QUEST_DATA | req:send,resp | 16 |
| 431 | GET_ISLAND_DATA | req:send,resp | 16 |
| 445 | ISLE_SWEEP | req:send,resp | 6 |
| 446 | GET_ISLE_DATA | req:send,resp | 19 |
| 449 | ISLE_RESET | req:send,resp | 6 |
| 508 | GetCrossFriend | req:send,resp | 16 |
| 671 | CHAT_CONNECT | req:send,resp | 16 |
| 693 | SyncPushSwitch | req:send,resp | 37 |
| 700 | GET_SERVER_EXCHANGE | req:send,resp | 16 |
| 733 | GET_BULLION_INFO | req:send,resp | 22 |
| 734 | BULLION_PRICE_REPORT | req:send,resp | 5 |
| 740 | LIMITED_TIME_OFFER_SCORE_OPNE | req:send,resp | 16 |
| 741 | LIMITED_TIME_OFFER_SCORE_INFO | req:send,resp | 16 |
| 742 | LIMITED_TIME_OFFER_SCORE_FREE_REWARD | req:send,resp | 3 |
| 750 | GET_TIMECARD_REWARD | req:send,resp | 3 |
| 756 | ACTIVITY_REVERSECARD_DATA | req:send,resp | 9 |
| 793 | INTEGRAL_DATA | req:send,resp | 19 |
| 836 | GET_ShakeMoneyTreeData | req:send,resp | 16 |
| 842 | GET_ACTIVITY_REWARD | req:send,resp | 51 |
| 846 | GET_SHAREBOX_ACTIVITY_REWARD | req:send,resp | 3 |
| 847 | GET_USER_SERVERLIST | req:send | 6 |
| 854 | GET_MY_CASTLE_FACE | req:send,resp | 16 |
| 858 | GET_MY_ARMYLINE_FACE | req:send,resp | 16 |
| 861 | HERO_GET_DATA | req:send,resp | 16 |
| 862 | HERO_RECRUIT | req:send,resp | 18 |
| 883 | GET_MY_HEADFRAMES | req:send,resp | 19 |
| 905 | GET_MARCH_TIME | req:send,resp | 147 |
| 909 | GET_PLAYER_POINT | req:send,resp | 3 |
| 917 | getBossInfo | req:send,resp | 3 |
| 930 | GET_GAME_NOTICE | req:send,resp | 16 |
| 933 | MAIL_nGetGroupList | req:send,resp | 13 |
| 938 | MAIL_nUnreadCount_Now | req:send,resp | 16 |
| 944 | ChatGroupGetList | req:send,resp | 16 |
| 953 | ALLIANCE_PVP | req:sendPBV2,resp | 16 |
| 954 | GET_CHAT_PUSH_LIST | req:sendPBV2,resp | 16 |
| 1000 | LEAVE_WORLDMAP | req:send,resp | 3 |
| 1001 | GET_TERRITORY_INFO | req:send,resp | 9 |
| 1004 | GET_WORLD_SITE_DATA | req:send,resp | 19 |
| 1020 | THRONE_KING_GIFT | req:send,resp | 3 |
| 1021 | GetRefugee | req:send,resp | 24 |
| 1024 | GET_AIRDROP_INFO | req:send,resp | 19 |
| 1036 | GET_THRONE_BATTLE_VOTE_DATA | req:send,resp | 16 |
| 1050 | GET_VOTE_TIME_DATA | req:send,resp | 16 |
| 1061 | RegisterSystemPush | req:send,resp | 15 |
| 1062 | UnregisterSystemPush | req:send,resp | 3 |
| 1070 | WORLDSITE_RECOMMOND | req:send,resp | 25 |
| 1083 | GET_MIX_TERRITORY_INFO | req:send,resp | 9 |
| 1123 | ALLIANCE_GET_MEMBER_RANK_LIST | req:send,resp | 25 |
| 1138 | ALLIANCE_GET_HELPLIST | req:send,resp | 11 |
| 1143 | ALLIANCE_GET_SCIENCE | req:send,resp | 16 |
| 1148 | ALLIANCE_SCIENCE_INFO | req:send,resp | 44 |
| 1149 | ALLIANCE_SHOP | req:send,resp | 11 |
| 1154 | ALLIANCE_GET_TERRITORY | req:send,resp | 19 |
| 1170 | GetAllianceExchangesByTypeHandlerNew | req:send,resp | 16 |
| 1171 | Get_Alliance_Chat_Reward_List | req:send,resp | 16 |
| 1196 | Get_Alliance_Free_Zone_Data | req:send,resp | 16 |
| 1197 | GET_ALLIANCE_SKILL | req:send,resp | 16 |
| 1200 | ALLIANCE_Assemblys | req:send,resp | 16 |
| 1207 | ALLIANCE_Assistances | req:send,resp | 16 |
| 1209 | ALLIANCE_AssistanceRecored | req:send,resp | 16 |
| 1210 | ALLIANCE_AssemblyBattleRecored | req:send,resp | 16 |
| 1318 | GET_LEARN_TALENT_DATA | req:send,resp | 16 |
| 1339 | FIND_MOD | req:send,resp | 16 |
| 1347 | ActivityCalendarGetData | req:send,resp | 19 |
| 1379 | Get_Treasure_Theme_Data | req:send,resp | 16 |
| 1398 | ProductionListGet | req:send,resp | 16 |
| 1409 | ACTIVITY_RECHARGE_SCORE_SHOP_INFO | req:send,resp | 3 |
| 1484 | EC_STRONGEST_LEADER_COMPETITION | req:send,resp | 16 |
| 1517 | GET_AIHELP_UNREAD | req:send,resp | 5 |
| 1577 | ENIGMA_BEAST_BREEDING_MAIN_INFO | req:sendPBV2,resp | 3 |
| 1633 | Adventure_Reward | req:send,resp | 3 |
| 1634 | Adventure_Sweep_Reward | req:send,resp | 3 |
| 1642 | ACTIVITY_GET_SCORE_REWARD | req:send,resp | 21 |
| 1658 | GET_WORLD_SERVER_BRIEFING | req:send,resp | 16 |
| 1661 | ARENA_PVE_MAIN_REQUEST | req:send,resp | 14 |
| 1664 | ARENA_PVE_RECORD_LOG | req:send,resp | 9 |
| 1673 | King_Mark_Get | req:send,resp | 16 |
| 1702 | GET_DECORATION_SUITS | req:send,resp | 16 |
| 1731 | CROSS_ARENA_MAIN_INFO | req:send,resp | 3 |
| 1733 | CROSS_ARENA_GET_CHALEENGE_LIST | req:send,resp | 120 |
| 1734 | CROSS_ARENA_ATTACK | req:send,resp | 27 |
| 1736 | CROSS_ARENA_GET_BATTLE_LOG | req:send,resp | 153 |
| 1740 | GET_HERO_BOND_INFO | req:send,resp | 16 |
| 1742 | GET_TRANSPORT_EFFECT_DATA | req:send,resp | 16 |
| 1748 | WORLDEMOJI_GET | req:send,resp | 16 |
| 1767 | HERO_USE_ACTIVE_SKILL | req:send,resp | 3 |
| 1768 | ELEMENT_SCIENCE_INFO | req:send,resp | 16 |
| 1775 | ActivityMonthSignIn | req:send,resp | 3 |
| 1777 | ACTIVITY_GET_ALL_SCORE_REWARD | req:send,resp | 18 |
| 1801 | MONEY_TREE_INFO_V1 | req:send,resp | 16 |
| 1802 | MONEY_TREE_CLICK_V1 | req:send,resp | 3 |
| 2015 | POWER_GET_DETAIL | req:send,resp | 16 |
| 2030 | GET_HERO_SWITCH_DATA | req:send,resp | 16 |
| 2035 | REQUEST_HERO_VIDEO_REWARD_LIST | req:send,resp | 16 |
| 3103 | ACTIVITY_GET_SINGLE_INFO | req:send,resp | 287 |
| 3140 | ACTIVITY_GET_ALL_TASK_REWARD | req:send,resp | 18 |
| 3227 | NBATTLE_ARENA_PVE_NEW_MORE_ATTACK | req:send,resp | 3 |
| 3517 | RadarStrength | req:send,resp | 3 |
| 3518 | RADAR_STORY | req:send,resp | 16 |
| 3570 | APPEARANCE_OPEN | req:sendPBV2,resp | 32 |
| 3630 | DECORATION_DRAW_ACTIVITY_DRAW | req:sendPB,resp | 3 |
| 3963 | DECORATION_CONTENT_SHOP_GET_INFO | req:sendPB,resp | 8 |
| 4001 | GET_OPC_STATE | req:send,resp | 67 |
| 4128 | Get_Building_Skill_Data | req:send,resp | 16 |
| 4135 | GET_EMPIRE_TREASURE_RANK_INFOS | req:send,resp | 16 |
| 4162 | GET_SECRET_WEAPON_INFO | req:sendPB,resp | 16 |
| 4165 | GET_SECRET_WEAPON_TASK_INFO | req:sendPB,resp | 16 |
| 4179 | GET_THOR_WORLD_SCIENCE | req:sendPB,resp | 16 |
| 4187 | GET_GLORIOUS_WORLD_TRAINING | req:sendPB,resp | 16 |
| 4203 | SHOPPING_CAR_BUY | req:sendPB,resp | 2 |
| 4204 | SHOPPING_CAR_INFO | req:sendPB,resp | 204 |
| 4394 | CONQUEROR2025_WASTELAND_SNOW_FIGHT_POINT_FLOOR | req:sendPBV2,resp | 3 |
| 4787 | GET_USER_EMOTION | req:sendPB,resp | 16 |
| 4807 | ROLL_DISCOUNT_RECHARGE_SCORE_SHOP | req:sendPB,resp | 3 |
| 5014 | GET_ALLIANCE_GIFT_INFO | req:send,resp | 16 |
| 5501 | MECHA_GET_ALL | req:send,resp | 16 |
| 5643 | MECHA_BATTLE_GET_INFO | req:sendPB,resp | 16 |
| 6001 | GET_BEHEMOTH_WORLD_INFO | req:sendPB,resp | 9 |
| 6010 | BEHEMOTH_GET_STAGE_INFO | req:send,resp | 16 |
| 6452 | ALL_HERO_EQUIPS | req:sendPB,resp | 16 |
| 6459 | HERO_EQUIP_SCHEMES | req:sendPB,resp | 16 |
| 6465 | HERO_EQUIP_INFO | req:sendPB,resp | 16 |
| 6470 | ESCORT_TRUCK_OPEN | req:sendPBV2,resp | 21 |
| 6471 | ESCORT_TRUCK_REFRESH | req:sendPBV2,resp | 24 |
| 6472 | ESCORT_TRUCK_ESCORT | req:sendPBV2,resp | 10 |
| 6481 | ESCORT_TRUCK_GET_REWARD | req:sendPBV2,resp | 15 |
| 6485 | ESCORT_TRUCK_GET_INFO | req:sendPBV2,resp | 8 |
| 6500 | FUNCTION_REMIND_GET_INFO | req:sendPBV2,resp | 16 |
| 6514 | AUTO_HUNT_GET_INFO | req:sendPBV2,resp | 16 |
| 6759 | Home_Get_Player_Attack_Log | req:send,resp | 16 |
| 7101 | ALLIANCE_BEHEMOTH_LIST | req:sendPB,resp | 145 |
| 7301 | WORLD_MODIFY_GET_INFO | req:sendPB,resp | 16 |
| 7341 | GET_RELIC_PILLAR_PVE_INFO | req:sendPB,resp | 16 |
| 7423 | MINE_CAVE_SHARE_HELP | req:sendPBV2,resp | 12 |
| 7426 | MINE_CAVE_SHARE_GATHER | req:sendPBV2,resp | 2 |
| 7501 | CROSS_TREASURE_INFO | req:sendPB,resp | 16 |
| 7503 | CROSS_TREASURE_SERVER_INFO | req:sendPB,resp | 6 |
| 7579 | CROSS_TREASURE_GRAIL_INFOS | req:sendPB,resp | 16 |
| 7588 | CS_HUNT_GRIAL_MSG | req:send,resp | 3 |
| 7611 | CROSS_ALLIANCE_ROYAL_OPEN | req:sendPBV2,resp | 16 |
| 9032 | LKM_GET_RED | req:sendPBV2,resp | 13 |
| 9625 | HAPPY_GO_GET_LIKE_PANEL | req:sendPBV2,resp | 6 |
| 9628 | HAPPY_GO_BUILDING_DRAW | req:sendPBV2,resp | 96 |
| 9630 | HAPPY_GO_GET_WORLD_LIST | req:sendPBV2,resp | 390 |
| 9708 | GET_ALL_AD_MONTH_CARD_REWARD | req:sendPBV2,resp | 2 |
| 9879 | GOLD_BRICK_GET_RATE_CFG | req:sendPBV2,resp | 16 |
| 9881 | GOLD_BRICK_GET_ONCE_TOKEN | req:sendPBV2,resp | 2 |
| 9882 | GET_ALL_COLLECTION_INFO | req:sendPBV2,resp | 16 |
| 9961 | NOTICE_BOARD_GET_INFO | req:sendPBV2,resp | 16 |
| 9972 | GET_WONDER_LOCAL_WAR_TAB_INFO | req:sendPBV2,resp | 16 |
| 10001 | PUSH_RESOURCE | push | 660 |
| 10002 | PUSH_STRTIPS | push | 17 |
| 10004 | PUSH_COMMON_TIPS | push | 180 |
| 10012 | PUSH_STAR | push | 12 |
| 10020 | PUSH_TERRITORY_INFO | push | 1 |
| 10028 | PUSH_ALLIANCE_ASSIST_DATA | push | 3678 |
| 10031 | PUSH_REWARD | push | 171 |
| 10052 | PUSH_NOTICE | push | 10 |
| 10054 | PUSH_NOTICE_PARA | push | 109 |
| 10055 | PUSH_BUFF | push | 176 |
| 10056 | PUSH_ALLIANCE_BUFF | push | 8 |
| 10066 | LKM_TASK_CHANGE | push | 75 |
| 10081 | LIKE_CHANGE | push | 8 |
| 10101 | PUSH_BUILDING | push | 5 |
| 10102 | PUSH_POINT | push | 3 |
| 10107 | DROP_BUILDING | push | 1 |
| 10109 | PUSH_BUILDINGS | push | 5 |
| 10163 | MARCH_ATTACKMONSTER_FINISH | push | 52 |
| 10169 | WORLD_SITE_PUSH | push | 1406 |
| 10173 | PUSH_THRONE_INFO | push | 8 |
| 10174 | PUSH_THRONE_KING_GIFT | push | 9 |
| 10183 | PUSH_AIRDROP_VOTE_TIME | push | 1 |
| 10185 | PUSH_CHANGE_APP_ICON | push | 8 |
| 10190 | Push_City_Skin_Interact | push | 42 |
| 10191 | Push_City_Skill_Data | push | 1 |
| 10203 | PUSH_ArmyBox | push | 1 |
| 10205 | ARMY_INFO_LIST | push | 149 |
| 10267 | WORLD_BOSS_APPEAR | push | 9 |
| 10268 | WORLD_BOSS_INFO | push | 32 |
| 10402 | PUSH_ITEMS | push | 214 |
| 10410 | PUSH_SHOP_BUY_LIMIT | push | 2 |
| 10411 | PUSH_SHOP_BUY_LIMIT_TIME | push | 1 |
| 10414 | EXCLUSIVE_SKILL_BUY_PUSH | push | 1 |
| 10423 | PUSH_ALLIANCE_INFO_CHANGE | push | 2 |
| 10427 | PUSH_ALLIANCE_HELP_ADD | push | 999 |
| 10428 | PUSH_ALLIANCE_HELP_REMOVE | push | 36 |
| 10430 | PUSH_ALLIANCE_SCIENCEDATA | push | 2150 |
| 10433 | PUSH_ALLIANCE_SHOP | push | 2 |
| 10434 | PUSH_ALLIANCE_BUILDING_CHANGE | push | 48 |
| 10447 | ALLIANCE_BADGE_AND_TASK_RED_DOT | push | 8 |
| 10454 | (未知) | push | 100 |
| 10460 | PUSH_STATE | push | 11 |
| 10502 | PUSH_EXCHANGE | push | 1 |
| 10504 | PUSH_FIRST_CHARGE_BENEFIT_CHANGE | push | 8 |
| 10510 | PUSH_TIME_CARDS | push | 1 |
| 10541 | ALLIANCE_TD_STATE | push | 8 |
| 10548 | ALLIANCE_TD_BEHEMOTH_MARCH_TIMES | push | 9 |
| 10582 | ALLIANCE_TD_B2_NUM | push | 8 |
| 10583 | ALLIANCE_TD_B2_FOCUS_FIRE_CHANGE | push | 8 |
| 10704 | PUSH_DAILY_QUEST_ALL_INFO | push | 1 |
| 10709 | PUSH_MAX_ITEM | push | 8 |
| 10720 | PUSH_UPDATA_DAILY_REQUEST | push | 24 |
| 10901 | PUSH_ACTIVITY_STATE | push | 139 |
| 10902 | PUSH_TREASURE_TIME | push | 9 |
| 10914 | PUSH_ALLIANCEBP_ACTIVITYPOINT | push | 796 |
| 10921 | PUSH_HERO_PICK_CONFIG | push | 9 |
| 10923 | V5_HERO_REISSUE_FUNC_INFO_INIT | push | 8 |
| 10926 | HERO_PENDING_TALENTS_CHANGE | push | 8 |
| 11006 | ACTIVITY_REVERSE_CARD | push | 1 |
| 11015 | MILITARY_RANK_SHOPS | push | 2 |
| 11016 | Push_PresetMarchData | push | 8 |
| 11018 | Push_AdventureData | push | 2 |
| 11025 | Push_Ship_Unlock | push | 8 |
| 11031 | PUSH_WORLDEMOJI_INIT | push | 8 |
| 11036 | PUSH_HERO_STATE_CHANGE | push | 122 |
| 11041 | PUSH_HERO_SKILL_TIPS | push | 48 |
| 11063 | WORLD_MAP_COMMAND_FUNC_INFO_INIT | push | 8 |
| 11065 | WORLD_MAP_COMMAND_INIT | push | 8 |
| 11077 | BIRTHDAY_INIT | push | 8 |
| 12000 | PUSH_ALLIANCE_Assembly | push | 3259 |
| 12001 | PUSH_ALLIANCE_Assembly_DEL | push | 806 |
| 12002 | PUSH_ALLIANCE_Assembly_Success | push | 804 |
| 12004 | PUSH_ALLIANCE_Assemblyed | push | 806 |
| 13000 | PUSH_SERVER_STATE | push | 8 |
| 13003 | CSB_SHOP_BUY_TIMES | push | 2 |
| 13200 | EIGHT_COUNTRY_STATUS | push | 8 |
| 13302 | CAB_ALLIANCE_BASE_INFO | push | 8 |
| 13310 | CAB_SHOP_BUY_TIMES | push | 1 |
| 19999 | RED_POINT_CHANGE | push | 18 |
| 20007 | SERVER_SCHEDULE_PUSH_INFO | push | 8 |
| 20008 | SERVER_SCHEDULE_TASK_INIT | push | 8 |
| 20020 | PUSH_MARCH_RESULT | push | 37 |
| 20032 | PUSH_ONE_MECHA_CHANGE | push | 10 |
| 20045 | FORMATION_V2_INFO | push | 104 |
| 21013 | DECORATION_SHOP_DATA_CHANGE | push | 1 |
| 21050 | CONQUEROR_ENERGY_FRAGMENTATION_STATUS | push | 8 |
| 21051 | CONQUEROR_ENERGY_FRAGMENTATION_DESC | push | 8 |
| 21200 | NEW_CAB_ALLIANCE_BASE_INFO | push | 8 |
| 21209 | TEAM_MATCH_BASE_INFO | push | 8 |
| 21300 | PUSH_COLOSSEUM_BATTLE_DATA | push | 8 |
| 21323 | SHOPPING_CAR_REFRESH_PUSH | push | 3 |
| 21324 | ISLAND_SHOP_REFRESH_PUSH | push | 2 |
| 21327 | PUSH_PLAYER_MECHA_SKIN_DATA | push | 8 |
| 21341 | RELIC_PILLAR_GVE_INFO | push | 8 |
| 21344 | RELIC_PILLAR_GVE_RED_POINT | push | 8 |
| 21367 | GOLD_BRICK_ACT_RED | push | 3 |
| 21368 | GOLD_BRICK_ACTIVITY_DATA_CHANGE | push | 3 |
| 21390 | CROSS_TREASURE_COLLECTION_FUNC_INFO | push | 8 |
| 21391 | CROSS_TREASURE_RED_POINT | push | 16 |
| 21454 | SNATCH_TREASURE_SHIP_RED_POINT | push | 8 |
| 21508 | WEEK_CARD | push | 9 |
| 21538 | ENIGMA_SECRET_ACTIVITY_INFO | push | 8 |
| 21550 | ESCORT_TRUCK_OPEN_INFO | push | 8 |
| 21610 | ENIGMA_CONQUEROR_ENERGY_FRAGMENTATION_STATUS | push | 8 |
| 21611 | ENIGMA_CONQUEROR_ENERGY_FRAGMENTATION_DESC | push | 8 |
| 21625 | CNC_MM_TRAIN_STATUS | push | 8 |
| 21658 | MECHA_CHIP_OVER_CLOCK_WISH_REWARD | push | 3 |
| 21711 | AD_MONTH_CARD_WATCH_INFO_PUSH | push | 1 |
| 21720 | GAME_CENTER_ACHIEVEMENT_PUSH | push | 1 |
| 21721 | GAME_CENTER_RANK_DATA_PUSH | push | 38 |
| 21745 | MONTH_CARD_V2_STATUS_CHANGE | push | 8 |
| 21773 | INFORMATION_SKIN_INFO_PUSH | push | 8 |
| 21774 | HALO_SKIN_INFO_PUSH | push | 8 |
| 21780 | SEND_MONTH_CARD | push | 8 |
| 21926 | NOTICE_BOARD_INFO_CHANGE | push | 2 |
| 21932 | WONDER_LOCAL_WAR_STATE_CHANGED | push | 8 |
| 22050 | SERIES_FROST_WARZONE_ICE_BEAST_WORLD_CHANGE | push | 8 |

## 已覆盖（抽样 40 条）

| cmd | name | 归属 feat |
|---|---|---|
| 1 | LOGIN | daily-deal,daily-supply |
| 102 | GET_ORDER | auto-coin-collect |
| 815 | ITEM_USE | auto-hunt,cs-hunt |
| 825 | GetTimeReward | daily-supply |
| 841 | GET_ACTIVITY_DATA | alliance-defender,titan-blessing |
| 856 | GET_ALL_MY_MARCH_INFO | march |
| 867 | CASINO_QUERY | casino-free |
| 868 | CASINO_GET_REWARD | casino-free |
| 901 | GET_WORLD_INFO | feast,map |
| 902 | MARCH_WORLD_POINT | alliance-boss,auto-defense |
| 906 | WORLD_SEARCH_MONSTER | map |
| 999 | GET_SINGLE_QUEUE_BATTLEPOWER | truck-intercept |
| 1031 | GET_TOWER_LIST | auto-farm |
| 1034 | GET_TOWERINFO | auto-farm |
| 1055 | GET_GUN_FIGHT_INFO | launch-silo |
| 1057 | GET_GUN_FIGHT_USER_INFO | launch-silo |
| 1058 | GET_GUN_FIGHT_USER_REWARD | launch-silo |
| 1067 | WORLDSITE_DONATE | alliance-science |
| 1139 | ALLIANCE_HELP_APPLY | alliance-help |
| 1141 | ALLIANCE_HELP_RECEIVE | alliance-help |
| 1144 | ALLIANCE_DOANTE_SCIENCE | alliance-science |
| 1160 | ALLIANCE_BOSS_GET_INFO | alliance-boss |
| 1161 | ALLIANCE_BOSS_DONATE | alliance-boss |
| 1177 | Receive_Alliance_Gift_Small_All | alliance-gift |
| 1178 | Receive_Alliance_Gift_Big | alliance-gift |
| 1193 | ALLIANCE_RECORD_DATA | auto-farm |
| 1195 | HELP_ALL_ALLIANCE_MEMBERS | alliance-help |
| 1201 | ALLIANCE_Assembly_Create | auto-hunt,fear-star-rally |
| 1204 | ALLIANCE_Assembly_Join | alliance-rally |
| 1353 | GET_ALLIANCE_DISPLAY_TIME | alliance-defender |
| 1387 | getStrengthenMakingData | potion-craft |
| 1426 | GET_CROSS_HOSPITAL_QUEUES | quick-repair |
| 1570 | ENIGMA_BEAST_GET_INFO | beast-breed |
| 1580 | ENIGMA_BEAST_BREEDING_OTHER_APPLY | beast-breed |
| 1581 | ENIGMA_BEAST_BREEDING_OTHER_APPLY_OP | beast-breed |
| 1582 | ENIGMA_BEAST_BREEDING_OTHER_APPLY_LIST | beast-breed |
| 1583 | ENIGMA_BEAST_BREEDING_MAIN_LIST | beast-breed |
| 1584 | ENIGMA_BEAST_BREEDING_BORN | beast-breed |
| 1585 | ENIGMA_BEAST_BREEDING_VISIT_LIST | beast-breed |
| 1587 | ENIGMA_BEAST_BREEDING_HELP | beast-breed |
