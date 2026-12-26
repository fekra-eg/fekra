import * as migration_20260812_093326_initial from './20260812_093326_initial';
import * as migration_20260812_120157_home_sections from './20260812_120157_home_sections';
import * as migration_20260812_211156_hero_tile_corner from './20260812_211156_hero_tile_corner';
import * as migration_20260813_125157_add_storage_prefix from './20260813_125157_add_storage_prefix';
import * as migration_20260813_131949_talent_panel_tone_side from './20260813_131949_talent_panel_tone_side';
import * as migration_20260813_135600_card_grid_variant from './20260813_135600_card_grid_variant';
import * as migration_20260813_160007_industries_block from './20260813_160007_industries_block';
import * as migration_20260813_161941_testimonial_stats from './20260813_161941_testimonial_stats';
import * as migration_20260813_165009_cta_feature_media from './20260813_165009_cta_feature_media';
import * as migration_20260813_165418_logo_cloud_badges from './20260813_165418_logo_cloud_badges';
import * as migration_20260813_165657_faq_footnote_cta from './20260813_165657_faq_footnote_cta';
import * as migration_20260813_171156_cta_band_tone from './20260813_171156_cta_band_tone';
import * as migration_20260814_004459_social_whatsapp from './20260814_004459_social_whatsapp';
import * as migration_20260814_124609_service_pages_blocks from './20260814_124609_service_pages_blocks';
import * as migration_20260814_135055_services_menu_roles_and_hero_tones from './20260814_135055_services_menu_roles_and_hero_tones';
import * as migration_20260818_114905_link_route_about_fika from './20260818_114905_link_route_about_fika';
import * as migration_20260825_235511_about_page_blocks from './20260825_235511_about_page_blocks';
import * as migration_20260826_145238_stats_item_icon from './20260826_145238_stats_item_icon';
import * as migration_20260829_202349_fika_page_blocks from './20260829_202349_fika_page_blocks';
import * as migration_20260831_133059_shared_section_block from './20260831_133059_shared_section_block';
import * as migration_20260927_225525_shared_section_testimonials from './20260927_225525_shared_section_testimonials';
import * as migration_20261005_204118_blog_html_content from './20261005_204118_blog_html_content';
import * as migration_20261020_091002_authors from './20261020_091002_authors';
import * as migration_20261020_120000_s3_object_key from './20261020_120000_s3_object_key';
import * as migration_20261022_081850_payload_3_90_auth from './20261022_081850_payload_3_90_auth';
import * as migration_20261103_140415_review_newsletter from './20261103_140415_review_newsletter';
import * as migration_20261107_170000_restore_storage_columns from './20261107_170000_restore_storage_columns';
import * as migration_20261215_200000_hq_address from './20261215_200000_hq_address';

export const migrations = [
  {
    up: migration_20260812_093326_initial.up,
    down: migration_20260812_093326_initial.down,
    name: '20260812_093326_initial',
  },
  {
    up: migration_20260812_120157_home_sections.up,
    down: migration_20260812_120157_home_sections.down,
    name: '20260812_120157_home_sections',
  },
  {
    up: migration_20260812_211156_hero_tile_corner.up,
    down: migration_20260812_211156_hero_tile_corner.down,
    name: '20260812_211156_hero_tile_corner',
  },
  {
    up: migration_20260813_125157_add_storage_prefix.up,
    down: migration_20260813_125157_add_storage_prefix.down,
    name: '20260813_125157_add_storage_prefix',
  },
  {
    up: migration_20260813_131949_talent_panel_tone_side.up,
    down: migration_20260813_131949_talent_panel_tone_side.down,
    name: '20260813_131949_talent_panel_tone_side',
  },
  {
    up: migration_20260813_135600_card_grid_variant.up,
    down: migration_20260813_135600_card_grid_variant.down,
    name: '20260813_135600_card_grid_variant',
  },
  {
    up: migration_20260813_160007_industries_block.up,
    down: migration_20260813_160007_industries_block.down,
    name: '20260813_160007_industries_block',
  },
  {
    up: migration_20260813_161941_testimonial_stats.up,
    down: migration_20260813_161941_testimonial_stats.down,
    name: '20260813_161941_testimonial_stats',
  },
  {
    up: migration_20260813_165009_cta_feature_media.up,
    down: migration_20260813_165009_cta_feature_media.down,
    name: '20260813_165009_cta_feature_media',
  },
  {
    up: migration_20260813_165418_logo_cloud_badges.up,
    down: migration_20260813_165418_logo_cloud_badges.down,
    name: '20260813_165418_logo_cloud_badges',
  },
  {
    up: migration_20260813_165657_faq_footnote_cta.up,
    down: migration_20260813_165657_faq_footnote_cta.down,
    name: '20260813_165657_faq_footnote_cta',
  },
  {
    up: migration_20260813_171156_cta_band_tone.up,
    down: migration_20260813_171156_cta_band_tone.down,
    name: '20260813_171156_cta_band_tone',
  },
  {
    up: migration_20260814_004459_social_whatsapp.up,
    down: migration_20260814_004459_social_whatsapp.down,
    name: '20260814_004459_social_whatsapp',
  },
  {
    up: migration_20260814_124609_service_pages_blocks.up,
    down: migration_20260814_124609_service_pages_blocks.down,
    name: '20260814_124609_service_pages_blocks',
  },
  {
    up: migration_20260814_135055_services_menu_roles_and_hero_tones.up,
    down: migration_20260814_135055_services_menu_roles_and_hero_tones.down,
    name: '20260814_135055_services_menu_roles_and_hero_tones',
  },
  {
    up: migration_20260818_114905_link_route_about_fika.up,
    down: migration_20260818_114905_link_route_about_fika.down,
    name: '20260818_114905_link_route_about_fika',
  },
  {
    up: migration_20260825_235511_about_page_blocks.up,
    down: migration_20260825_235511_about_page_blocks.down,
    name: '20260825_235511_about_page_blocks',
  },
  {
    up: migration_20260826_145238_stats_item_icon.up,
    down: migration_20260826_145238_stats_item_icon.down,
    name: '20260826_145238_stats_item_icon',
  },
  {
    up: migration_20260829_202349_fika_page_blocks.up,
    down: migration_20260829_202349_fika_page_blocks.down,
    name: '20260829_202349_fika_page_blocks',
  },
  {
    up: migration_20260831_133059_shared_section_block.up,
    down: migration_20260831_133059_shared_section_block.down,
    name: '20260831_133059_shared_section_block',
  },
  {
    up: migration_20260927_225525_shared_section_testimonials.up,
    down: migration_20260927_225525_shared_section_testimonials.down,
    name: '20260927_225525_shared_section_testimonials',
  },
  {
    up: migration_20261005_204118_blog_html_content.up,
    down: migration_20261005_204118_blog_html_content.down,
    name: '20261005_204118_blog_html_content',
  },
  {
    up: migration_20261020_091002_authors.up,
    down: migration_20261020_091002_authors.down,
    name: '20261020_091002_authors',
  },
  {
    up: migration_20261020_120000_s3_object_key.up,
    down: migration_20261020_120000_s3_object_key.down,
    name: '20261020_120000_s3_object_key',
  },
  {
    up: migration_20261022_081850_payload_3_90_auth.up,
    down: migration_20261022_081850_payload_3_90_auth.down,
    name: '20261022_081850_payload_3_90_auth',
  },
  {
    up: migration_20261103_140415_review_newsletter.up,
    down: migration_20261103_140415_review_newsletter.down,
    name: '20261103_140415_review_newsletter'
  },
  {
    up: migration_20261107_170000_restore_storage_columns.up,
    down: migration_20261107_170000_restore_storage_columns.down,
    name: '20261107_170000_restore_storage_columns',
  },
  {
    up: migration_20261215_200000_hq_address.up,
    down: migration_20261215_200000_hq_address.down,
    name: '20261215_200000_hq_address',
  },
];
