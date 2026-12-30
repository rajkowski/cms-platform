/**
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 * Licensed under the Apache License, Version 2.0
 * 
 * Widget Registry
 * Manages available widgets and their metadata
 * 
 * Properties Support:
 * - Select fields can use two formats for options:
 *   1. Simple array (value same as label): options: ['default', 'vertical']
 *   2. Labeled objects (separate value and display label):
 *      options: [
 *        { value: 'default', label: 'Default Layout' },
 *        { value: 'vertical', label: 'Vertical Stack' }
 *      ]
 * 
 * @author matt rajkowski
 * @created 10/16/25 12:00 PM
 */

class WidgetRegistry {
  constructor() {
    this.widgets = new Map();
    this.categoryOrder = ['Essential Widgets', 'Useful Widgets'];
    this.widgetOrder = new Map([
      ['Essential Widgets', [
        'content',
        'pageBreadcrumb',
        'pageSummary',
        'pageChildren',
        'pageTableOfContents',
        'pageFiles',
        'pageLabels'
      ]],
      ['Useful Widgets', [
        'image',
        'hero',
        'contentSlider',
        'tableOfContents',
        'contentTabs',
        'statisticCard',
        'itemsList',
        'blogPostList',
        'blogPost',
        'form',
        'upcomingCalendarEvents'
      ]],
      ['User Profile', [
        'myInfo',
        'myActivityDashboard',
        'myActivity',
        'mySiteInfo',
        'emailSubscribe'
      ]]
    ]);
    this.loadWidgetDefinitions();
  }
  
  /**
   * Load widget definitions
   */
  loadWidgetDefinitions() {

    // Content widgets
    this.register('hero', {
      name: 'Hero',
      category: 'Useful Widgets',
      icon: 'fa-image',
      description: 'Prominent page introduction with an optional image and call to action',
      properties: {
        title: { type: 'text', label: 'Title', required: true, default: 'Welcome' },
        subtitle: { type: 'text', label: 'Subtitle' },
        buttonName: { type: 'text', label: 'Button Text' },
        buttonLink: { type: 'text', label: 'Button URL' },
        alignment: {
          type: 'iconGroup',
          label: 'Text Alignment',
          options: [
            { value: 'left', label: 'Left', icon: 'fa fa-align-left' },
            { value: 'center', label: 'Center', icon: 'fa fa-align-center' },
            { value: 'right', label: 'Right', icon: 'fa fa-align-right' }
          ],
          default: 'center'
        },
        view: {
          type: 'iconGroup',
          label: 'View',
          options: [
            { value: 'default', label: 'Default', icon: 'fa fa-image' },
            { value: 'side-by-side', label: 'Side-By-Side', icon: 'fa fa-columns' }
          ],
          default: 'default'
        },
        padding: { type: 'range', label: 'Vertical Padding', min: 0, max: 20, step: 0.5, unit: 'rem', default: 5 },
        image: { type: 'image', label: 'Background Image URL' },
        overlayOpacity: { type: 'range', label: 'Image Overlay Opacity', min: 0, max: 100, step: 1, unit: '%', default: 55 },
        textColor: { type: 'color', label: 'Text Color' },
        gradientStartColor: { type: 'color', label: 'Gradient Start Color' },
        gradientEndColor: { type: 'color', label: 'Gradient End Color' },
        gradientDirection: {
          type: 'select',
          label: 'Gradient Direction',
          options: [
            { value: '135deg', label: 'Top Left to Bottom Right' },
            { value: '225deg', label: 'Top Right to Bottom Left' },
            { value: '180deg', label: 'Top to Bottom' },
            { value: '90deg', label: 'Left to Right' }
          ],
          default: '135deg'
        },
        backgroundColor: { type: 'color', label: 'Fallback Background Color' }
      }
    });

    this.register('image', {
      name: 'Image',
      category: 'Useful Widgets',
      icon: 'fa-image',
      description: 'Display an image from the image library or upload a new one',
      properties: {
        image: { type: 'image', label: 'Image', required: true },
        alt: { type: 'text', label: 'Alternative Text', required: false },
        caption: { type: 'textarea', label: 'Caption', required: false },
        display: {
          type: 'select',
          label: 'Display',
          options: [
            { value: 'natural', label: 'Natural Size' },
            { value: 'cover', label: 'Fill Area (Crop)' },
            { value: 'contain', label: 'Fit Entire Image' }
          ],
          default: 'natural'
        },
        aspectRatio: {
          type: 'select',
          label: 'Crop / Display Shape',
          options: [
            { value: 'auto', label: 'Automatic' },
            { value: '1 / 1', label: 'Square (1:1)' },
            { value: '4 / 3', label: 'Landscape (4:3)' },
            { value: '3 / 2', label: 'Landscape (3:2)' },
            { value: '16 / 9', label: 'Widescreen (16:9)' },
            { value: '21 / 9', label: 'Cinematic (21:9)' }
          ],
          default: 'auto'
        },
        link: { type: 'text', label: 'Link URL', required: false },
        class: { type: 'text', label: 'CSS Class', required: false }
      }
    });

    this.register('content', {
      name: 'Content',
      category: 'Essential Widgets',
      icon: 'fa-file-lines',
      description: 'Rich text content block',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        uniqueId: { type: 'contentUniqueId', label: 'Content Repository ID', required: true, default: 'GENERATE' },
        html: { type: 'html', label: 'Fallback HTML Content (optional)', required: false, default: '<p>Content</p>' },
        videoBackgroundUrl: { type: 'text', label: 'Video Background URL' }
      }
    });

    // Other Content
    this.register('contentAccordion', {
      name: 'Accordion',
      category: 'Content',
      icon: 'fa-list',
      description: 'Collapsible content sections',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        uniqueId: { type: 'contentUniqueId', label: 'Content Repository ID', required: true, default: 'GENERATE' },
        html: { type: 'html', label: 'Fallback HTML Content (optional)', required: false, default: '<h1>Title</h1><p>&gt; Item to expand</p><p>The item content goes here...</p><hr /><p>&gt; Item to expand</p><p>The item content goes here...</p><hr />' },
        accordionClass: { type: 'text', label: 'Accordion CSS Class' },
        innerAccordionClass: { type: 'text', label: 'Inner Accordion CSS Class' },
        expandTopLevel: { type: 'checkbox', label: 'Expand Top Level', default: false },
      }
    });
    
    this.register('contentSlider', {
      name: 'Slider/Slideshow',
      category: 'Useful Widgets',
      icon: 'fa-images',
      description: 'Interactive slideshows',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        uniqueId: { type: 'contentUniqueId', label: 'Content Repository ID', required: true, default: 'GENERATE' },
        html: { type: 'html', label: 'Fallback HTML Content (optional)', required: false, default: '<p>Multiple slide content separated by HR</p>' },
        view: {
          type: 'select',
          label: 'Control View',
          options: [
            { value: 'classic', label: 'Classic' },
            { value: 'modern', label: 'Modern' }
          ],
          default: 'modern'
        },
        smallCardCount: { type: 'number', label: 'Small Screen Slides', min: 1, default: 1 },
        mediumCardCount: { type: 'number', label: 'Medium Screen Slides', min: 1 },
        largeCardCount: { type: 'number', label: 'Large Screen Slides', min: 1 },
        slidesPerGroup: { type: 'number', label: 'Slides Per Group', min: 1, default: 1 },
        rows: { type: 'number', label: 'Slide Rows', min: 1, max: 20, default: 1 },
        direction: {
          type: 'select',
          label: 'Slide Direction',
          options: ['horizontal', 'vertical'],
          default: 'horizontal'
        },
        centerSlidesHorizontally: { type: 'checkbox', label: 'Center Slides Horizontally', default: false },
        centerSlidesVertically: { type: 'checkbox', label: 'Center Slides Vertically', default: false },
        showControls: { type: 'checkbox', label: 'Show Controls', default: false },
        showLeftControl: { type: 'checkbox', label: 'Show Left/Up Control', default: true },
        showRightControl: { type: 'checkbox', label: 'Show Right/Down Control', default: true },
        showPagination: { type: 'checkbox', label: 'Show Pagination', default: true },
        paginationType: {
          type: 'select',
          label: 'Pagination Style',
          options: [
            { value: 'bullets', label: 'Dots' },
            { value: 'fraction', label: 'Counter (1/4)' }
          ],
          default: 'bullets'
        },
        loop: { type: 'checkbox', label: 'Loop', default: true },
        grabCursor: { type: 'checkbox', label: 'Show Grab Cursor', default: false },
        spaceBetween: { type: 'number', label: 'Space Between Slides (px)', min: 0, default: 15 },
        autoplayDelay: { type: 'number', label: 'Autoplay Delay (ms)', default: '5000' },
        speed: { type: 'number', label: 'Transition Duration (ms)', min: 0, default: 300 },
        carouselClass: { type: 'text', label: 'Carousel CSS Class', required: false },
        cardClass: { type: 'text', label: 'Card CSS Class', required: false },
      }
    });

    this.register('card', {
      name: 'Icon Card',
      category: 'Content',
      icon: 'fa-vcard',
      description: 'A card with a title, icon, and link',
      properties: {
        title: { type: 'text', label: 'Title', required: false, default: 'Card Title' },
        description: { type: 'textarea', label: 'Description', required: false },
        icon: { type: 'icon', label: 'Icon', required: false, default: '' },
        linkTitle: { type: 'text', label: 'Link Title', required: false, default: '' },
        link: { type: 'text', label: 'Link', required: false, default: '' },
        linkIcon: { type: 'icon', label: 'Link Icon', required: false },
        class: {
          type: 'select',
          label: 'Card Style',
          options: [
            { value: 'card', label: 'Standard' },
            { value: 'card radius', label: 'Rounded' },
            { value: 'card shadow', label: 'Elevated' },
            { value: 'card radius shadow', label: 'Rounded and Elevated' },
            { value: 'card primary', label: 'Primary' },
            { value: 'card secondary', label: 'Secondary' }
          ],
          default: 'card'
        }
      }
    });

    this.register('contentCards', {
      name: 'Multiple Cards',
      category: 'Content',
      icon: 'fa-th',
      description: 'Content card grid',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        uniqueId: { type: 'contentUniqueId', label: 'Content Repository ID', required: true, default: 'GENERATE' },
        html: { type: 'html', label: 'Fallback HTML Content (optional)', required: false, default: '<p>Multiple card content separated by HR</p>' },
        gridMargin: { type: 'checkbox', label: 'Set Grid Margin CSS', default: false },
        smallCardCount: {
          type: 'number',
          label: 'Small Screen Cards',
          description: 'Number of cards per row on small screens',
          default: 1
        },
        mediumCardCount: {
          type: 'number',
          label: 'Medium Screen Cards',
          description: 'Number of cards per row on medium screens'
        },
        largeCardCount: {
          type: 'number',
          label: 'Large Screen Cards',
          description: 'Number of cards per row on large screens'
        },
        cardClass: {
          type: 'select',
          label: 'Card Style',
          options: [
            { value: 'card', label: 'Standard' },
            { value: 'card radius', label: 'Rounded' },
            { value: 'card shadow', label: 'Elevated' },
            { value: 'card radius shadow', label: 'Rounded and Elevated' },
            { value: 'card primary', label: 'Primary' },
            { value: 'card secondary', label: 'Secondary' }
          ],
          default: 'card'
        }
      }
    });

    // Page widgets
    this.register('pageBreadcrumb', {
      name: 'Breadcrumbs',
      description: 'Displays breadcrumb navigation for the current page hierarchy.',
      category: 'Essential Widgets',
      icon: 'fa-angle-double-right',
      properties: {
        showRootPage: { type: 'checkbox', label: 'Show Root Page', default: false },
        separator: { type: 'text', label: 'Separator', default: ' / ' },
        maxItems: { type: 'number', label: 'Maximum Items', default: 10 }
      }
    });

    this.register('pageSummary', {
      name: 'Page Summary',
      description: 'Displays a summary of the current page including creation/modification information.',
      category: 'Essential Widgets',
      icon: 'fa-list-alt',
      properties: {}
    });

    this.register('pageTableOfContents', {
      name: 'Table of Contents',
      description: 'Displays a dynamically generated table of contents from page headings.',
      category: 'Essential Widgets',
      icon: 'fa-list',
      properties: {
        title: { type: 'text', label: 'Title', default: 'Table of Contents' },
        minHeadingLevel: { type: 'number', label: 'Minimum Heading Level', default: 1 },
        maxHeadingLevel: { type: 'number', label: 'Maximum Heading Level', default: 3 },
        showToTop: { type: 'checkbox', label: 'Show To Top Link', default: true },
        showIfEmpty: { type: 'checkbox', label: 'Show If Empty', default: false },
        itemUniqueId: { type: 'text', label: 'Item Unique ID (optional, uses item description instead of page content)', required: false }
      }
    });

    this.register('pageChildren', {
      name: 'Related Pages',
      description: 'Displays related pages based on the current page hierarchy.',
      category: 'Essential Widgets',
      icon: 'fa-sitemap',
      properties: {
        useRootParent: { type: 'checkbox', label: 'Use Root Parent', default: false },
        pageLink: { type: 'text', label: 'Parent Page Link (optional)', default: '' },
        maxDepth: { type: 'number', label: 'Maximum Depth', default: 1 },
        filterPublished: { type: 'checkbox', label: 'Filter Published', default: true },
        showCount: { type: 'checkbox', label: 'Show Count', default: false }
      }
    });

    this.register('pageFiles', {
      name: 'File Attachments',
      description: 'Displays files attached to the current page.',
      category: 'Essential Widgets',
      icon: 'fa-paperclip',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false }
      }
    });

    this.register('pageLabels', {
      name: 'Page Tags/Labels',
      description: 'Displays labels or tags associated with the current page.',
      category: 'Essential Widgets',
      icon: 'fa-tag',
      properties: {
        searchLink: { type: 'text', label: 'Search Page Link', default: '/search' }
      }
    });

    // Other widgets
    this.register('tableOfContents', {
      name: 'Vertical Menu',
      category: 'Useful Widgets',
      icon: 'fa-book',
      description: 'A table of contents backed by a database entry',
      properties: {
        uniqueId: { type: 'text', label: 'Shared Repository ID', required: true },
        link: { type: 'text', label: 'Named Title Link at Top of List (name=/link)' }
      }
    });

    this.register('contentTabs', {
      name: 'Horizontal Tabs',
      category: 'Useful Widgets',
      icon: 'fa-folder-open',
      description: 'Content tab container from XML',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        tabs: {
          type: 'xml',
          label: 'Tabs',
          required: true,
          schema: {
            type: 'array',
            items: {
              type: 'object',
              name: 'tab',
              attributes: {
                name: { type: 'text', label: 'Tab Title', required: true },
                linkId: { type: 'text', label: 'Tab Div Sequential Id', required: true },
                contentUniqueId: { type: 'contentUniqueId', label: 'Content Repository ID', required: true, default: 'GENERATE' },
              }
            }
          }
        },
        useLinks: { type: 'checkbox', label: 'Use Links Instead of Divs', default: false },
        smudge: { type: 'checkbox', label: 'Selected Tab Sets Anchor in URL', default: true },
      }
    });

    this.register('button', {
      name: 'Button',
      category: 'Other',
      icon: 'fa-square',
      description: 'A button',
      properties: {
        name: { type: 'text', label: 'Button Text', required: true, default: 'Go' },
        link: { type: 'text', label: 'Link URL' },
        class: { type: 'text', label: 'Button CSS Class' }
      }
    });

    this.register('link', {
      name: 'Link',
      category: 'Other',
      icon: 'fa-link',
      description: 'A hyperlink',
      properties: {
        name: { type: 'text', label: 'Link Text', required: true },
        link: { type: 'text', label: 'Link URL' },
        cssClass: { type: 'text', label: 'CSS Class' }
      }
    });

    this.register('contentReveal', {
      name: 'Content with Panel Reveal',
      category: 'Content',
      icon: 'fa-plus',
      description: 'Reveals content when clicked',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        uniqueId: { type: 'contentUniqueId', label: 'Content Repository ID', required: true },
        html: { type: 'html', label: 'Fallback HTML Content (optional)', required: false },
        attach: { type: 'select', label: 'Attach Side', options: ['left', ''], default: '' },
        animate: { type: 'select', label: 'Animate Directions', options: ['up', 'down', 'right', 'left', 'fade'], default: 'left' },
        useIcon: { type: 'checkbox', label: 'Use Icon on Button', default: false },
        revealClass: { type: 'text', label: 'Reveal CSS Class', required: false },
        size: { type: 'text', label: 'Reveal Size CSS Class', required: false },
      }
    });

    this.register('contentGallery', {
      name: 'Image Gallery',
      category: 'Content',
      icon: 'fa-th-large',
      description: 'An image gallery of content items',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        uniqueId: { type: 'contentUniqueId', label: 'Content Repository ID', required: true },
        html: { type: 'html', label: 'Fallback HTML Content (optional)', required: false }
      }
    });

    this.register('contentCarousel', {
      name: 'Slide Carousel',
      category: 'Content',
      icon: 'fa-images',
      description: 'A slide carousel of content items',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        uniqueId: { type: 'contentUniqueId', label: 'Content Repository ID', required: true },
        html: { type: 'html', label: 'Fallback HTML Content (optional)', required: false },
        carouselSize: { type: 'select', label: 'Carousel Size', options: ['tiny', 'small', 'medium', 'large'], default: 'small' },
        carouselTitle: { type: 'text', label: 'Carousel Title', required: false },
        display: { type: 'select', label: 'Display As Blocks', options: ['text', 'images'], default: 'text' },
        showControls: { type: 'checkbox', label: 'Show Controls', default: true },
        showLeftControl: { type: 'checkbox', label: 'Show Left Control', default: true },
        showRightControl: { type: 'checkbox', label: 'Show Right Control', default: true },
        showBullets: { type: 'checkbox', label: 'Show Bullet Slide Count', default: true },
        pauseOnHover: { type: 'checkbox', label: 'Pause on Hover', default: true },
        timerDelay: { type: 'number', label: 'Timer Delay Between Slides (ms)', default: '-1' },
        carouselClass: { type: 'text', label: 'Carousel CSS Class', required: false },
      }
    });

    this.register('form', {
      name: 'Form',
      category: 'Useful Widgets',
      icon: 'fa-check-square',
      description: 'A form',
      properties: {
        formUniqueId: {
          type: 'formUniqueId',
          label: 'Form Repository ID',
          required: false,
          description: 'Optional. Select a saved form to use its fields and settings.'
        },
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false, disabledBy: 'formUniqueId' },
        subtitle: { type: 'text', label: 'Widget Subtitle', required: false, disabledBy: 'formUniqueId' },
        useCaptcha: { type: 'checkbox', label: 'Display a Captcha', default: true, disabledBy: 'formUniqueId' },
        checkForSpam: { type: 'checkbox', label: 'Check Content and Mark for Spam', default: true, disabledBy: 'formUniqueId' },
        buttonName: { type: 'text', label: 'Button Name', default: 'Submit', disabledBy: 'formUniqueId' },
        successTitle: { type: 'text', label: 'Success Title to Display', disabledBy: 'formUniqueId' },
        successMessage: { type: 'text', label: 'Success Message to Display', default: 'Your information has been submitted.', disabledBy: 'formUniqueId' },
        emailTo: { type: 'text', label: 'Email Address For Form Contents', disabledBy: 'formUniqueId' },
        fields: {
          type: 'xml',
          label: 'Fields',
          required: true,
          disabledBy: 'formUniqueId',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              name: 'field',
              attributes: {
                name: { type: 'text', label: 'Label', required: true },
                required: { type: 'checkbox', label: 'Required', default: false },
                value: { type: 'text', label: 'Parameter Name', required: true },
                placeholder: { type: 'text', label: 'Placeholder', required: false },
                type: { type: 'select', label: 'Type', options: ['', 'email', 'list'], default: '' },
                list: { type: 'text', label: 'List Items (comma separated)', required: false },
              }
            }
          }
        },
      }
    });

    // Dashboard widgets
    this.register('progressCard', {
      name: 'Progress Card',
      category: 'Dashboard',
      icon: 'fa-tasks',
      description: 'A card with a progress bar',
      properties: {
        label: { type: 'text', label: 'Label', required: false },
        value: { type: 'text', label: 'Label Value', required: false },
        maxLabel: { type: 'text', label: 'Max Label', default: 'maxLabel' },
        progress: { type: 'number', label: 'Progress Value', required: true, default: 0 },
        maxValue: { type: 'number', label: 'Max Value', required: true, default: 100 },
        link: { type: 'text', label: 'Link' },
        textColor: { type: 'color', label: 'Text Color', default: '#000000' },
        subheaderColor: { type: 'color', label: 'Sub Header Color', default: '#000000' },
        progressColor: { type: 'color', label: 'Progress Color', default: '#ffcc02' },
        remainderColor: { type: 'color', label: 'Remained Color', default: '#1f1e22' },
        // Example of labeled options - display label different from saved value
        view: { 
          type: 'select', 
          label: 'View', 
          options: [
            { value: 'default', label: 'Default Layout' },
            { value: 'vertical', label: 'Vertical Stack' }
          ],
          default: 'default'
        }
      }
    });

    this.register('statisticCard', {
      name: 'Statistic Card',
      description: 'Displays a card with a key statistic and an icon.',
      category: 'Useful Widgets',
      icon: 'fa-chart-bar',
      properties: {
        label: {
          type: 'text',
          label: 'Label',
          description: 'The label for the statistic',
          default: 'Statistic'
        },
        value: {
          type: 'number',
          label: 'Value',
          description: 'The numerical value of the statistic',
          default: '0'
        },
        icon: {
          type: 'icon',
          label: 'Icon',
          description: 'A Font Awesome icon to display',
          default: 'chart-bar'
        },
        link: {
          type: 'text',
          label: 'Link',
          description: 'An optional page URL to link to (/example)',
          default: ''
        },
        iconColor: {
          type: 'color',
          label: 'Icon Color',
          description: 'Color for the icon (e.g., #ffffff or theme.color)',
          default: 'theme.body.text.color'
        },
        view: {
          label: 'View',
          type: 'select',
          options: ['default', 'vertical'],
          description: 'Set to "vertical" for a vertical layout',
          default: 'default'
        }
      }
    });

    // User Profile widgets
    this.register('myInfo', {
      name: 'My Info',
      category: 'User Profile',
      icon: 'fa-user-circle',
      description: 'Displays profile details for the logged-in user',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        showName: { type: 'checkbox', label: 'Show Name', default: true },
        showNickname: { type: 'checkbox', label: 'Show Nickname', default: false },
        showEmail: { type: 'checkbox', label: 'Show Email', default: false },
        showJoinDate: { type: 'checkbox', label: 'Show Join Date', default: true }
      }
    });

    this.register('myActivityDashboard', {
      name: 'My Activity Dashboard',
      category: 'User Profile',
      icon: 'fa-chart-bar',
      description: 'Displays recent activity statistics for the logged-in user',
      properties: {}
    });

    this.register('myActivity', {
      name: 'My Activity',
      category: 'User Profile',
      icon: 'fa-history',
      description: 'Displays recent activity history for the logged-in user',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        showWhenEmpty: { type: 'checkbox', label: 'Show When Empty', default: true }
      }
    });

    this.register('mySiteInfo', {
      name: 'My Site Info',
      category: 'User Profile',
      icon: 'fa-users',
      description: 'Displays the site roles and groups for the logged-in user',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false }
      }
    });

    this.register('emailSubscribe', {
      name: 'Email Subscribe',
      category: 'User Profile',
      icon: 'fa-envelope',
      description: 'A form to subscribe to a mailing list',
      properties: {
        list: { type: 'text', label: 'List Unique ID', required: true },
        buttonName: { type: 'text', label: 'Button Name' },
        returnPage: { type: 'text', label: 'Return Page' }
      }
    });

    this.register('blogPostList', {
      name: 'Blog Post List',
      category: 'Useful Widgets',
      icon: 'fa-newspaper',
      description: 'A list of blog posts',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        blogUniqueId: { type: 'text', label: 'Blog Repository ID', required: true },
        type: { type: 'select', label: 'Type of List', options: ['default', 'recent'], default: 'default' },
        view: { type: 'select', label: 'View As', options: ['default', 'masonry', 'overview', 'titles', 'cards', 'featured'], default: 'default' },
        limit: { type: 'number', label: 'Items Per Page', default: 10},
        showWhenEmpty: { type: 'checkbox', label: 'Show When Empty', default: true },
        showPaging: { type: 'checkbox', label: 'Show Paging', default: true },
        showSort: { type: 'checkbox', label: 'Show Sort', default: false },
        showAuthor: { type: 'checkbox', label: 'Show Author', default: true },
        showDate: { type: 'checkbox', label: 'Show Date', default: true },
        addDateToTitle: { type: 'checkbox', label: 'Add Date to Title', default: false },
        showTags: { type: 'checkbox', label: 'Show Tags', default: false },
        showImage: { type: 'checkbox', label: 'Show Image', default: true },
        showSummary: { type: 'checkbox', label: 'Show Summary', default: true },
        showReadMore: { type: 'checkbox', label: 'Show Read More Link', default: true },
        readMoreText: { type: 'text', label: 'Read More Text Label', default: 'Read more' },
        showBullets: { type: 'checkbox', label: 'Show Bullets in Title View', default: false },
        smallCardCount: {
          type: 'number',
          label: 'Small Screen Cards',
          description: 'Number of cards per row on small screens (default: 3)',
          default: 3
        },
        mediumCardCount: {
          type: 'number',
          label: 'Medium Screen Cards',
          description: 'Number of cards per row on medium screens'
        },
        largeCardCount: {
          type: 'number',
          label: 'Large Screen Cards',
          description: 'Number of cards per row on large screens'
        },
        cardClass: { type: 'text', label: 'Card CSS Class', required: false }
      }
    });

    this.register('blogPost', {
      name: 'Blog Post',
      category: 'Other',
      icon: 'fa-newspaper',
      description: 'Displays a single blog post',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon' },
        title: { type: 'text', label: 'Widget Title' },
        blogUniqueId: { type: 'text', label: 'Blog Repository ID', required: true },
        showTitle: { type: 'checkbox', label: 'Show Title', default: true },
        showAuthor: { type: 'checkbox', label: 'Show Author', default: true },
        showDate: { type: 'checkbox', label: 'Show Date', default: true },
        showHeaderImage: { type: 'checkbox', label: 'Show Header Image', default: true },
        link: { type: 'text', label: 'Edit Return Page' }
      }
    });

    this.register('albumGallery', {
      name: 'Folder Album Gallery',
      category: 'Content',
      icon: 'fa-images',
      description: 'A folder\'s list of albums (subfolders) to be used with the photo gallery',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        folderUniqueId: { type: 'text', label: 'Folder Unique ID', required: true },
        controlId: { type: 'text', label: 'Control Id', default: 'myAlbum' },
        limit: { type: 'number', label: 'Items Per Page', default: 12, min: 1 },
        cardClass: { type: 'text', label: 'Card CSS Class', required: false }
      }
    });

    this.register('photoGallery', {
      name: 'Folder Photo Gallery',
      category: 'Content',
      icon: 'fa-camera-retro',
      description: 'A gallery of photos',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        folderUniqueId: { type: 'text', label: 'Folder Unique ID', required: true },
        showCaption: { type: 'checkbox', label: 'Show Caption', default: true },
        isSticky: { type: 'checkbox', label: 'Is Sticky', default: false },
        marginTop: { type: 'number', label: 'Sticky Margin Top Value', default: 8 },
        controlId: { type: 'text', label: 'Control Id', default: 'myAlbum' }
      }
    });

    this.register('fileList', {
      name: 'Folder File List',
      category: 'Content',
      icon: 'fa-file-alt',
      description: 'A list of files',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        folderUniqueId: { type: 'text', label: 'Folder Unique ID' },
        showWhenEmpty: { type: 'checkbox', label: 'Show When Empty', default: true },
        showLinks: { type: 'checkbox', label: 'Show Links', default: true },
        useViewer: { type: 'checkbox', label: 'Enable Viewer', default: false },
        withinLastDays: {
          type: 'number',
          label: 'Sent Within Last Days',
          description: 'Files sent within the last X days (default: -1)',
          default: -1
        },
        rules: { 
          type: 'select', 
          label: 'Access Rules', 
          options: ['role-based', 'user-created']
        },
        orderBy: { 
          type: 'select', 
          label: 'Sort Order', 
          options: ['newest', 'oldest', 'descending', 'ascending'],
          default: 'ascending'
        }
      }
    });

    this.register('fileDropZone', {
      name: 'Folder File Drop Zone',
      category: 'Content',
      icon: 'fa-upload',
      description: 'A drop zone for uploading files',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        folderUniqueId: { type: 'text', label: 'Folder Unique ID', required: true }
      }
    });

    this.register('socialMediaLinks', {
      name: 'Social Media Icons',
      description: 'Displays a list of this system\'s social media icons, linking to external websites.',
      category: 'Content',
      icon: 'fa-share-alt',
      properties: {
        iconClass: { type: 'text', label: 'CSS Class for Icons', default: 'margin-left-10' }
      }
    });

    this.register('instagram', {
      name: 'Instagram Feed',
      description: 'Displays a feed of recent Instagram posts.',
      category: 'Content',
      icon: 'fab fa-instagram',
      properties: {
        title: {
          type: 'text',
          label: 'Title',
          description: 'An optional title for the widget'
        },
        icon: {
          type: 'text',
          label: 'Icon',
          description: 'An optional icon for the title'
        },
        limit: {
          type: 'number',
          label: 'Limit',
          description: 'The number of posts to display (default: 8)'
        },
        cardClass: {
          type: 'text',
          label: 'Card CSS Class',
          description: 'CSS class to apply to each post card'
        },
        smallCardCount: {
          type: 'number',
          label: 'Small Screen Cards',
          description: 'Number of cards per row on small screens (default: 6)',
          default: 6
        },
        mediumCardCount: {
          type: 'number',
          label: 'Medium Screen Cards',
          description: 'Number of cards per row on medium screens'
        },
        largeCardCount: {
          type: 'number',
          label: 'Large Screen Cards',
          description: 'Number of cards per row on large screens'
        }
      }
    });

    this.register('drawIOViewer', {
      name: 'Draw.io Viewer',
      description: 'Displays a Draw.io diagram from the document repository.',
      category: 'Content',
      icon: 'fa-diagram-project',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false }
      }
    });

    this.register('datasetViewer', {
      name: 'Table from Dataset',
      description: 'Displays a dataset in a table with optional paging, sorting, and filtering controls.',
      category: 'Content',
      icon: 'fa-table',
      properties: {
        icon: {
          type: 'icon',
          label: 'Widget Icon',
          required: false
        },
        title: {
          type: 'text',
          label: 'Widget Title',
          required: false
        },
        dataset: {
          type: 'text',
          label: 'Dataset Name',
          description: 'The name of the dataset to display'
        },
        columns: {
          type: 'text',
          label: 'Columns to Display',
          description: 'Comma-separated list of column names (leave blank to display all)'
        },
        showPaging: {
          type: 'checkbox',
          label: 'Show Paging Controls',
          default: true
        },
        showSort: {
          type: 'checkbox',
          label: 'Show Sort Controls',
          default: true
        },
        showFilter: {
          type: 'checkbox',
          label: 'Show Filter Controls',
          default: true
        },
        showMetadata: {
          type: 'checkbox',
          label: 'Show Metadata',
          default: true,
          description: 'Display dataset metadata like last updated and total records'
        },
        showWhenEmpty: {
          type: 'checkbox',
          label: 'Show When Empty',
          default: true,
          description: 'Display the widget even if the dataset is empty'
        },
        pageSize: {
          type: 'number',
          label: 'Records Per Page',
          default: 25,
          description: 'Number of records to display per page (User Story 3)'
        },
        firstcolumn: {
          type: 'text',
          label: 'First Column',
          description: 'Column name to move to the first position (User Story 1)'
        },
        headings: {
          type: 'text',
          label: 'Custom Column Headings',
          description: 'Comma-separated custom heading labels, use empty strings to skip columns (User Story 2)'
        },
        sortBy: {
          type: 'text',
          label: 'Default Sort Column',
          description: 'Column name to sort by default (User Story 4)'
        },
        reverseSort: {
          type: 'checkbox',
          label: 'Reverse Sort Direction',
          default: false,
          description: 'Reverse the default sort order (User Story 5)'
        },
        cql: {
          type: 'text',
          label: 'Filter Criteria',
          description: 'Comma-separated key=value pairs for filtering (User Story 6, e.g., status=active,type=primary)'
        },
        id: {
          type: 'text',
          label: 'Widget Configuration ID',
          description: 'Optional ID for tracking widget configuration (User Story 7)'
        }
      }
    });

    // E-Commerce widgets
    this.register('productBrowser', {
      name: 'Product Browser',
      category: 'E-Commerce',
      icon: 'fa-store',
      description: 'A list of products',
      properties: {
        view: { type: 'select', label: 'View', options: ['grid', 'list'] },
        showImages: { type: 'checkbox', label: 'Show Images' },
        showPrice: { type: 'checkbox', label: 'Show Price' },
        showDescription: { type: 'checkbox', label: 'Show Description' },
        showAddToCart: { type: 'checkbox', label: 'Show Add to Cart' },
        rows: { type: 'number', label: 'Rows' },
        class: { type: 'text', label: 'CSS Class' }
      }
    });

    this.register('addToCart', {
      name: 'Add to Cart',
      category: 'E-Commerce',
      icon: 'fa-cart-plus',
      description: 'An add to cart button',
      properties: {
        sku: { type: 'text', label: 'SKU', required: true },
        name: { type: 'text', label: 'Button Text' },
        class: { type: 'text', label: 'CSS Class' }
      }
    });

    this.register('cart', {
      name: 'Cart',
      category: 'E-Commerce',
      icon: 'fa-shopping-cart',
      description: 'The shopping cart',
      properties: {
        checkoutPage: { type: 'text', label: 'Checkout Page' }
      }
    });

    // Calendar widgets
    this.register('calendar', {
      name: 'Calendar',
      category: 'Calendar',
      icon: 'fa-calendar-alt',
      description: 'A calendar',
      properties: {
        calendarUniqueId: { type: 'text', label: 'Calendar Repository ID' },
        default: { type: 'select', label: 'View', options: ['month', 'list', 'day'], default: 'month' },
        view: { type: 'select', label: 'Placement Size', options: ['default', 'small'], default: 'default' },
        height: { type: 'number', label: 'Optional Height Value', default: '' },
        showEvents: { type: 'checkbox', label: 'Show Events', default: true },
        showHolidays: { type: 'checkbox', label: 'Show Holidays', default: true },
        showMoodleEvents: { type: 'checkbox', label: 'Show Moodle Events', default: false },
        moodleTextColor: { type: 'color', label: 'Moodle Text Color', default: '#000000' },
        moodleBackgroundColor: { type: 'color', label: 'Moodle Background Color', default: '#ffffff' }
      }
    });

    this.register('upcomingCalendarEvents', {
      name: 'Upcoming Calendar Events',
      category: 'Useful Widgets',
      icon: 'fa-calendar-check',
      description: 'A list of upcoming calendar events',
      properties: {
        calendarUniqueId: { type: 'text', label: 'Calendar Repository ID' },
        view: { type: 'select', label: 'Display As', options: ['list', 'cards'], default: 'list' },
        showWhenEmpty: { type: 'checkbox', label: 'Show When Empty', default: true },
        daysToShow: { type: 'number', label: 'Days to Show', default: '-1' },
        monthsToShow: { type: 'number', label: 'Months to Show', default: '1' },
        showMonthName: { type: 'checkbox', label: 'Show Month Name', default: true },
        showEventLink: { type: 'checkbox', label: 'Show Event Link', default: true },
        includeLastEvent: { type: 'checkbox', label: 'Include Last Previous Event', default: false },
        limit: { type: 'number', label: 'Max Events', default: '-1' },
        smallCardCount: {
          type: 'number',
          label: 'Small Screen Cards',
          description: 'Number of cards per row on small screens (default: 6)'
        },
        mediumCardCount: {
          type: 'number',
          label: 'Medium Screen Cards',
          description: 'Number of cards per row on medium screens'
        },
        largeCardCount: {
          type: 'number',
          label: 'Large Screen Cards',
          description: 'Number of cards per row on large screens'
        },
        cardClass: { type: 'text', label: 'Card CSS Class' },
        calendarLink: { type: 'text', label: 'Custom Link to Calendar' },
        titles: { type: 'text', label: 'Card Titles (Past|Current|Upcoming)' }
      }
    });

    this.register('calendarEventDetails', {
      name: 'Calendar Event Details',
      category: 'Calendar',
      icon: 'fa-calendar-alt',
      description: 'A calendar event',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon' },
        title: { type: 'text', label: 'Widget Title' },
      }
    });

    // Map widgets
    this.register('map', {
      name: 'Map',
      category: 'Map',
      icon: 'fa-map-marked-alt',
      description: 'A map',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon' },
        title: { type: 'text', label: 'Widget Title' },
        coordinates: { type: 'text', label: 'Coordinates (comma-separated)' },
        latitude: { type: 'text', label: 'Latitude' },
        longitude: { type: 'text', label: 'Longitude' },
        mapHeight: { type: 'number', label: 'Height', default: '290' },
        mapZoomLevel: { type: 'number', label: 'Zoom Level', default: '12' },
        showMarker: { type: 'checkbox', label: 'Show a Map Marker', default: true },
        markerTitle: { type: 'text', label: 'Marker Title' },
        markerText: { type: 'text', label: 'Marker Caption Text' },
      }
    });

    // Collection widgets
    this.register('directory', {
      name: 'Directory',
      category: 'Collections',
      icon: 'fa-address-book',
      description: 'A list of collections',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon' },
        title: { type: 'text', label: 'Widget Title' },
        view: { type: 'select', label: 'View', options: ['default', 'cards'] }
      }
    });

    this.register('categoriesList', {
      name: 'Categories List',
      category: 'Collections',
      icon: 'fa-sitemap',
      description: 'A list of categories',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon' },
        title: { type: 'text', label: 'Widget Title' },
        collectionUniqueId: { type: 'collectionUniqueId', label: 'Collection Repository ID', required: true },
        basedOnItems: { type: 'checkbox', label: 'Only Show the Categories Used by the Items', default: false },
        listingsLink: { type: 'text', label: 'Link to go back to the Listings', required: false },
      }
    });

    this.register('itemsList', {
      name: 'Items List or Table',
      category: 'Useful Widgets',
      icon: 'fa-list-alt',
      description: 'Display collection items using a layout suited to the content.',
      propertyGroups: [
        { name: 'content', label: 'Content', hint: 'Choose the source and layout' },
        { name: 'results', label: 'Results', hint: 'Filter and page the collection' },
        { name: 'display', label: 'Item Display', views: ['list', 'cards', 'tags'] },
        { name: 'list', label: 'List View', views: ['list'] },
        { name: 'cards', label: 'Card Views', views: ['cards', 'category-cards'] },
        { name: 'table', label: 'Table View', views: ['table'] },
        { name: 'tags', label: 'Tags View', views: ['tags'] }
      ],
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', group: 'content' },
        title: { type: 'text', label: 'Widget Title', group: 'content' },
        view: {
          type: 'select',
          label: 'View',
          options: [
            { value: 'list', label: 'List' },
            { value: 'table', label: 'Table' },
            { value: 'tags', label: 'Tags' },
            { value: 'cards', label: 'Cards' },
            { value: 'category-cards', label: 'Category Cards' },
            { value: 'jobs', label: 'Jobs List' }
          ],
          default: 'list',
          group: 'content'
        },
        collectionUniqueId: {
          type: 'collectionUniqueId',
          label: 'Collection',
          required: false,
          group: 'content',
          description: 'Leave blank to derive the collection from the current page path.'
        },
        category: {
          type: 'collectionCategory',
          label: 'Category',
          group: 'content',
          collectionProperty: 'collectionUniqueId',
          description: 'Only show items in the selected category.'
        },
        nearbyItemUniqueId: { type: 'text', label: 'Items Near', group: 'results', description: 'Enter an item unique ID to find items within 30 miles of it.' },
        showMine: { type: 'checkbox', label: 'Show only items I belong to', default: false, group: 'results' },
        showWhenEmpty: { type: 'checkbox', label: 'Render the widget when no items match', default: false, group: 'results' },
        useUserRegion: { type: 'checkbox', label: "Filter by the user's selected region", default: false, group: 'results' },
        limit: { type: 'number', label: 'Items Per Page', default: 20, min: 1, group: 'results' },
        sortBy: {
          type: 'select',
          label: 'Sort Results By',
          options: [
            { value: 'title', label: 'Title' },
            { value: 'new', label: 'Newest first' }
          ],
          default: 'title',
          group: 'results'
        },
        showPaging: { type: 'checkbox', label: 'Show paging controls', default: true, group: 'results', views: ['list', 'table', 'cards', 'category-cards', 'jobs'] },
        filter: {
          type: 'collectionFilter',
          label: 'Filters',
          required: false,
          group: 'results',
          collectionProperty: 'collectionUniqueId',
          description: 'All filters must match. Use tags for one-of-any matching.'
        },
        showLink: { type: 'checkbox', label: 'Link item names', default: true, group: 'display', views: ['list', 'cards', 'tags'] },
        showImage: { type: 'checkbox', label: 'Show item images', default: false, group: 'display', views: ['list', 'cards'] },
        showIcon: { type: 'checkbox', label: 'Show category or collection icons', default: false, group: 'display', views: ['list', 'cards'] },
        showSummary: { type: 'checkbox', label: 'Show item summaries', default: false, group: 'cards', views: ['cards'] },
        showCategory: { type: 'checkbox', label: 'Show category name', default: false, group: 'display', views: ['list', 'cards'] },
        showCategoryIcon: { type: 'checkbox', label: 'Show category icon', default: true, group: 'cards', views: ['cards'] },
        showAddress: { type: 'checkbox', label: 'Show address', default: true, group: 'cards', views: ['cards', 'category-cards'] },
        showKeywords: { type: 'checkbox', label: 'Show keywords', default: true, group: 'cards', views: ['cards', 'category-cards'] },
        showUrl: { type: 'checkbox', label: 'Show item URL', default: false, group: 'list', views: ['list'] },
        showBullets: { type: 'checkbox', label: 'Show bullets', default: false, group: 'list', views: ['list'] },
        showActionLinks: { type: 'checkbox', label: 'Show action links', default: false, group: 'cards', views: ['cards'] },
        showCollectionIcon: { type: 'checkbox', label: 'Show collection icon', default: true, group: 'tags', views: ['tags'] },
        showLaunchLink: { type: 'checkbox', label: 'Show launch link', default: false, group: 'display', views: ['list', 'cards'] },
        useItemLink: { type: 'checkbox', label: 'Link to the item URL', default: false, group: 'display', views: ['list', 'cards'] },
        useInfoLink: { type: 'checkbox', label: 'Link to the item details page', default: true, group: 'cards', views: ['cards'] },
        infoLabel: { type: 'text', label: 'Details Link Label', default: 'Get Info', required: false, group: 'cards', views: ['cards'] },
        launchLabel: { type: 'text', label: 'Launch Link Label', default: 'Launch', required: false, group: 'display', views: ['list', 'cards'] },
        columns: {
          type: 'orderedColumns',
          label: 'Columns',
          required: false,
          group: 'table',
          views: ['table'],
          collectionProperty: 'collectionUniqueId',
          description: 'Select fields and move them into the desired display order.'
        },
        trimValue: {
          type: 'number',
          label: 'Trim Title Length',
          description: 'Maximum title length used in table view before truncation',
          default: 50,
          min: 1,
          group: 'table',
          views: ['table']
        },
        smallGridCount: {
          type: 'number',
          label: 'Small Screen Grid Width',
          description: 'Foundation grid columns per card on small screens (12 fills the row)',
          default: 6,
          min: 1,
          max: 12,
          group: 'cards',
          views: ['cards', 'category-cards']
        },
        mediumGridCount: {
          type: 'number',
          label: 'Medium Screen Grid Width',
          description: 'Foundation grid columns per card on medium screens (12 fills the row)',
          default: 4,
          min: 1,
          max: 12,
          group: 'cards',
          views: ['cards', 'category-cards']
        },
        largeGridCount: {
          type: 'number',
          label: 'Large Screen Grid Width',
          description: 'Foundation grid columns per card on large screens (12 fills the row)',
          default: 3,
          min: 1,
          max: 12,
          group: 'cards',
          views: ['cards', 'category-cards']
        }
      }
    });

    // itemsSearchForm
    // itemFields
    // itemFileList
    // itemMembersList
    // itemRelationshipsList
    // activityList

    this.register('addItemButton', {
      name: 'Add Item Button',
      category: 'Collections',
      icon: 'fa-plus-circle',
      description: 'A button to add an item',
      properties: {
        collection: { type: 'text', label: 'Collection Repository ID', required: true },
        name: { type: 'text', label: 'Button Text' },
        class: { type: 'text', label: 'CSS Class' }
      }
    });

    // myAccountDetails
    // myEmailPreferences
    // myOrderHistory

    // Other widgets
    this.register('logo', {
      name: 'Logo',
      category: 'Other',
      icon: 'fa-gem',
      description: 'The site logo',
      properties: {
        link: { type: 'text', label: 'Link URL' }
      }
    });

    this.register('copyright', {
      name: 'Copyright',
      category: 'Other',
      icon: 'fa-copyright',
      description: 'A copyright notice',
      properties: {}
    });

    this.register('systemAlert', {
      name: 'System Alert',
      category: 'Other',
      icon: 'fa-exclamation-triangle',
      description: 'A system-wide alert message',
      properties: {}
    });

    this.register('toggleMenu', {
      name: 'Toggle Menu',
      category: 'Other',
      icon: 'fa-bars',
      description: 'A button to toggle a menu',
      properties: {
        menu: { type: 'text', label: 'Menu Unique ID', required: true }
      }
    });

    this.register('mainMenu', {
      name: 'Main Menu',
      category: 'Other',
      icon: 'fa-stream',
      description: 'The main navigation menu',
      properties: {}
    });

    this.register('globalMessage', {
      name: 'Global Message',
      category: 'Other',
      icon: 'fa-info-circle',
      description: 'A global message',
      properties: {}
    });

    this.register('systemMessages', {
      name: 'System Messages',
      category: 'System',
      icon: 'fa-comment-alt',
      description: 'System messages',
      properties: {}
    });

    this.register('breadcrumbs', {
      name: 'Breadcrumbs (Manual)',
      category: 'Other',
      icon: 'fa-angle-double-right',
      description: 'Manual Breadcrumb navigation',
      properties: {
        links: {
          type: 'xml',
          label: 'Links',
          required: true,
          schema: {
            type: 'array',
            items: {
              type: 'object',
              name: 'link',
              attributes: {
                name: { type: 'text', label: 'Page Title', required: true },
                value: { type: 'text', label: 'Page Link', required: false },
              }
            }
          }
        },
        blogUniqueId: { type: 'text', label: 'Blog Repository ID to check links against' },
      }
    });

    this.register('menu', {
      name: 'Menu',
      category: 'Other',
      icon: 'fa-bars',
      description: 'A menu',
      properties: {
        title: { type: 'text', label: 'Widget Title' },
        id: { type: 'text', label: 'Menu HTML ID' },
        class: { type: 'text', label: 'Menu CSS Class (vertical)' },
        wrap: { type: 'checkbox', label: 'Allow Menu to Wrap', default: true },
        useHighlight: { type: 'checkbox', label: 'Set Active CSS', default: false },
        showWhenEmpty: { type: 'checkbox', label: 'Show When Empty', default: false },
        showWhenOneEntry: { type: 'checkbox', label: 'Show When One Entry', default: true },
        redirectToFirstTabWithAccess: { type: 'checkbox', label: 'Redirect to First Tab With Access', default: false },
        tocUniqueId: { type: 'text', label: 'Table of Contents Repository ID' },
        links: {
          type: 'xml',
          label: 'Links',
          required: false,
          schema: {
            type: 'array',
            items: {
              type: 'object',
              name: 'link',
              attributes: {
                name: { type: 'text', label: 'Page Title', required: true },
                link: { type: 'text', label: 'Page Link', required: true },
                class: { type: 'text', label: 'CSS Class', required: false },
                role: { type: 'text', label: 'Role Required (guest, users)', required: false },
                group: { type: 'text', label: 'Group Required (csv)', required: false },
                rule: { type: 'text', label: 'Rule (site.login, site.registrations)', required: false },
                icon: { type: 'text', label: 'Icon', required: false },
                iconOnly: { type: 'checkbox', label: 'Icon Only', default: false }, 
                type: { type: 'select', label: 'Link Type', options: ['', 'admin', 'cart'], default: '' },
              }
            }
          }
        },
      }
    });

    this.register('searchForm', {
      name: 'Search Form',
      category: 'Search',
      icon: 'fa-search',
      description: 'A search form',
      properties: {
        placeholder: { type: 'text', label: 'Placeholder Text', default: 'Search the site...' },
        linkText: { type: 'text', label: 'Button Text', default: 'Search' },
        expand: { type: 'checkbox', label: 'Expand input field when selected', default: false }
      }
    });

    this.register('searchInfo', {
      name: 'Search Info',
      category: 'Search',
      icon: 'fa-info',
      description: 'Displays what the user searched for and a summary',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon' },
        title: { type: 'text', label: 'Widget Title' },
      }
    });
    

    this.register('webPageSearchResults', {
      name: 'Web Page Search Results',
      category: 'Search',
      icon: 'fa-file-alt',
      description: 'Displays web page search results',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        limit: { type: 'number', label: 'Max results to show', default: 15 },
        requirePageInNavigation: { type: 'checkbox', label: 'Require Page in Navigation', default: false },
        showWhenEmpty: { type: 'checkbox', label: 'Show When Empty', default: true }
      }
    });

    this.register('webPageTitleSearchResults', {
      name: 'Web Page Title Search Results',
      category: 'Search',
      icon: 'fa-file-alt',
      description: 'Displays web page title search results',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        limit: { type: 'number', label: 'Limit', default: 15 },
        showWhenEmpty: { type: 'checkbox', label: 'Show When Empty', default: false }
      }
    });

    this.register('blogPostSearchResults', {
      name: 'Blog Post Search Results',
      category: 'Search',
      icon: 'fa-file-alt',
      description: 'Displays blog post search results',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        limit: { type: 'number', label: 'Limit', default: 15 },
        showWhenEmpty: { type: 'checkbox', label: 'Show When Empty', default: false },
        sortBy: { type: 'select', label: 'Sort Results By', options: ['results', 'new'] },
        showPaging: { type: 'checkbox', label: 'Show Paging', default: false },
      }
    });

    this.register('calendarSearchResults', {
      name: 'Calendar Event Search Results',
      category: 'Search',
      icon: 'fa-calendar',
      description: 'Displays calendar event search results',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        limit: { type: 'number', label: 'Limit', default: 3 },
        showWhenEmpty: { type: 'checkbox', label: 'Show When Empty', default: false }
      }
    });

    this.register('itemsSearchResults', {
      name: 'Directory Items Search Results',
      category: 'Search',
      icon: 'fa-file-alt',
      description: 'Displays collection item search results',
      properties: {
        icon: { type: 'icon', label: 'Widget Icon', required: false },
        title: { type: 'text', label: 'Widget Title', required: false },
        limit: { type: 'number', label: 'Limit', default: 15 },
        showWhenEmpty: { type: 'checkbox', label: 'Show When Empty', default: false },
        sortBy: { type: 'select', label: 'Sort Results By', options: ['results', 'new'] },
        showPaging: { type: 'checkbox', label: 'Show Paging', default: false },
        useItemLink: { type: 'checkbox', label: 'Use URL from Item For Link', default: false },
      }
    });

    /*
    this.register('tableOfContentsEditor', {
      name: 'Table of Contents Editor',
      category: 'System',
      icon: 'fa-edit',
      description: 'An editor for a table of contents',
      properties: {
        uniqueId: { type: 'text', label: 'Unique ID', required: true }
      }
    });
    */

    this.register('imageUpload', {
      name: 'Image Upload',
      description: 'Handles image uploads and returns a URL.',
      category: 'Content',
      icon: 'fa-upload',
      properties: {}
    });

    this.register('imageBrowser', {
      name: 'Image Browser',
      description: 'Displays a gallery of uploaded images to select from.',
      category: 'System',
      icon: 'fa-images',
      properties: {
        title: {
          type: 'text',
          label: 'Title',
          description: 'A title to show for the widget'
        },
        icon: {
          type: 'text',
          label: 'Icon',
          description: 'A Font Awesome icon to show with the title'
        }
      }
    });

    this.register('videoBrowser', {
      name: 'Video Browser',
      description: 'Displays a gallery of uploaded videos to select from.',
      category: 'System',
      icon: 'fa-video',
      properties: {
        title: {
          type: 'text',
          label: 'Title',
          description: 'A title to show for the widget'
        },
        icon: {
          type: 'text',
          label: 'Icon',
          description: 'A Font Awesome icon to show with the title'
        }
      }
    });

    this.register('fileBrowser', {
      name: 'File Browser',
      description: 'Displays a gallery of uploaded files to select from.',
      category: 'System',
      icon: 'fa-file',
      properties: {
        title: {
          type: 'text',
          label: 'Title',
          description: 'A title to show for the widget'
        },
        icon: {
          type: 'text',
          label: 'Icon',
          description: 'A Font Awesome icon to show with the title'
        }
      }
    });

    this.register('wiki', {
      name: 'Wiki',
      description: 'Displays a navigable wiki.',
      category: 'Content',
      icon: 'fa-book',
      properties: {
        title: {
          type: 'text',
          label: 'Title',
          description: 'A title to show for the widget'
        },
        icon: {
          type: 'text',
          label: 'Icon',
          description: 'A Font Awesome icon to show with the title'
        },
        wikiUniqueId: {
          type: 'text',
          label: 'Wiki Repository ID',
          description: 'The unique ID of the wiki to display'
        }
      }
    });

    this.register('wikiEditor', {
      name: 'Wiki Editor',
      description: 'Provides an editor for a wiki page.',
      category: 'System',
      icon: 'fa-edit',
      properties: {}
    });

    this.register('superset', {
      name: 'Superset Dashboard',
      description: 'Renders an embedded Superset dashboard.',
      category: 'Dashboard',
      icon: 'fa-chart-pie',
      properties: {
        dashboardValue: {
          type: 'text',
          label: 'Dashboard Value',
          description: 'The value/ID of the dashboard to display'
        },
        dashboardEmbeddedId: {
          type: 'text',
          label: 'Embedded ID',
          description: 'The embedded ID for the dashboard'
        },
        height: {
          type: 'text',
          label: 'Height',
          description: 'The height of the dashboard container (e.g., 300px)'
        },
        hideChartTitle: {
          type: 'boolean',
          label: 'Hide Chart Title',
          description: 'Whether to hide the chart title (default: true)'
        },
        hideChartControls: {
          type: 'boolean',
          label: 'Hide Chart Controls',
          description: 'Whether to hide the chart controls (default: true)'
        },
        clause: {
          type: 'text',
          label: 'RLS Clause',
          description: 'Row-Level Security (RLS) clause to apply'
        }
      }
    });

    this.register('leaderboard', {
      name: 'Leaderboard',
      description: 'Displays a leaderboard from a dataset.',
      category: 'Content',
      icon: 'fa-trophy',
      properties: {
        title: {
          type: 'text',
          label: 'Title',
          description: 'An optional title for the widget'
        },
        icon: {
          type: 'text',
          label: 'Icon',
          description: 'An optional icon for the title'
        },
        dataset: {
          type: 'text',
          label: 'Dataset Name',
          description: 'The name of the dataset to use for the leaderboard'
        }
      }
    });

    this.register('remoteContent', {
      name: 'Remote Content',
      description: 'Securely fetch and display all or part of a remote web page.',
      category: 'Content',
      icon: 'fa-cloud-download-alt',
      propertyGroups: [
        { name: 'source', label: 'Remote Source', hint: 'Choose the page to load' },
        { name: 'target', label: 'Content Target', hint: 'Visually mark the fragment to include' },
        { name: 'presentation', label: 'Presentation', hint: 'Wrap and format the result' },
        { name: 'legacy', label: 'Advanced Markers', hint: 'For older marker-based configurations' }
      ],
      properties: {
        url: {
          type: 'text',
          label: 'Page URL',
          description: 'The public HTTP or HTTPS page to fetch.',
          required: true,
          openInNewTab: true,
          group: 'source'
        },
        selector: {
          type: 'cssSelector',
          label: 'CSS Selector',
          description: 'Choose a fragment such as main, article, #content, or .article-body. Leave blank to include the whole page.',
          group: 'target'
        },
        selectorMatch: {
          type: 'select',
          label: 'Matching Elements',
          description: 'Use every matching fragment or only the first one.',
          options: [
            { value: 'all', label: 'Include all matches' },
            { value: 'first', label: 'Include the first match' }
          ],
          default: 'all',
          group: 'target'
        },
        includeSelector: {
          type: 'checkbox',
          label: 'Include Matching Container',
          description: 'Keep the selected element itself. Turn off to keep only its contents.',
          default: true,
          group: 'target'
        },
        title: {
          type: 'text',
          label: 'Title',
          description: 'An optional title for the content block.',
          group: 'presentation'
        },
        icon: {
          type: 'icon',
          label: 'Icon',
          description: 'An optional icon for the title.',
          group: 'presentation'
        },
        includeTags: {
          type: 'checkbox',
          label: 'Include Marker Text',
          description: 'Include the start and end marker text in the legacy capture.',
          default: true,
          group: 'legacy'
        },
        startTag: {
          type: 'text',
          label: 'Start Marker',
          description: 'Raw text that marks the beginning of the legacy fragment.',
          group: 'legacy'
        },
        endTag: {
          type: 'text',
          label: 'End Marker',
          description: 'Raw text that marks the end of the legacy fragment.',
          group: 'legacy'
        },
        adjustTable: {
          type: 'checkbox',
          label: 'Make Tables Scrollable',
          description: 'Add horizontal scrolling to wide tables.',
          default: false,
          group: 'presentation'
        }
      }
    });

    console.log('Widget registry loaded:', this.widgets.size, 'widgets');
  }
  
  /**
   * Register a widget
   */
  register(type, definition) {
    this.widgets.set(type, definition);
  }
  
  /**
   * Get widget definition
   */
  get(type) {
    return this.widgets.get(type);
  }
  
  /**
   * Check if widget exists
   */
  has(type) {
    return this.widgets.has(type);
  }
  
  /**
   * Get all widgets
   */
  getAll() {
    return Array.from(this.widgets.values());
  }

  /**
   * Return a compact widget catalog for constrained AI generation.
   */
  getAICatalog() {
    return Array.from(this.widgets.entries()).map(([type, definition]) => ({
      type,
      description: definition.description || definition.name || type,
      properties: Object.entries(definition.properties || {}).map(([name, property]) => ({
        name,
        type: property.type,
        required: Boolean(property.required),
        default: property.default,
        options: Array.isArray(property.options)
          ? property.options.map(option => typeof option === 'string' ? option : option.value).filter(Boolean)
          : undefined
      }))
    }));
  }
  
  /**
   * Get widgets by category
   */
  getByCategory(category) {
    return this.getEntriesByCategory(category).map(([, definition]) => definition);
  }

  /**
   * Get widget entries by category
   */
  getEntriesByCategory(category) {
    const widgetOrder = this.widgetOrder.get(category);
    const entries = Array.from(this.widgets.entries()).filter(([, widget]) => widget.category === category);
    if (!widgetOrder) {
      return entries;
    }
    return entries.sort(([firstType], [secondType]) => {
      const firstIndex = widgetOrder.indexOf(firstType);
      const secondIndex = widgetOrder.indexOf(secondType);
      const firstOrder = firstIndex === -1 ? widgetOrder.length : firstIndex;
      const secondOrder = secondIndex === -1 ? widgetOrder.length : secondIndex;
      return firstOrder - secondOrder;
    });
  }
  
  /**
   * Get all categories
   */
  getCategories() {
    const categories = new Set();
    this.widgets.forEach(widget => {
      if (widget.category) {
        categories.add(widget.category);
      }
    });
    return Array.from(categories).sort((first, second) => {
      const firstIndex = this.categoryOrder.indexOf(first);
      const secondIndex = this.categoryOrder.indexOf(second);
      if (firstIndex === -1 && secondIndex === -1) {
        return 0;
      }
      if (firstIndex === -1) {
        return 1;
      }
      if (secondIndex === -1) {
        return -1;
      }
      return firstIndex - secondIndex;
    });
  }
}
