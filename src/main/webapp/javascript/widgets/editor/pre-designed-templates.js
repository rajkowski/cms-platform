// Pre-designed page templates for the visual page editor
// This file is auto-included by visual-page-editor.jsp

window.preDesignedTemplateLabels = {
  ...(window.fileBasedTemplateLabels || {}),
  "landing": "Simple Landing Page",
  "modern-long": "Modern Landing Page",
  "app-landing": "App Landing Page",
  "agency": "Creative Agency",
  "services": "Services Overview",
  "portfolio": "Portfolio",
  "dashboard": "Dashboard",
  "sales": "Sales Promo",
  "about": "About Us",
  "contact": "Contact Form",
  "faq": "FAQ Page",
  "blog": "Blog",
  "team": "Team Directory",
  "pricing": "Pricing Plans",
  "event": "Event Landing Page",
  "resource-library": "Resource Library"
};

window.preDesignedTemplates = {
  ...(window.fileBasedTemplates || {}),
  "modern-long": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Welcome to Modern Solutions',
          subtitle: 'Practical technology and an experienced team, ready to move your business forward.',
          buttonName: 'Discover Our Services',
          buttonLink: '/services',
          alignment: 'center',
          backgroundColor: '#0f172a',
          gradientStartColor: '#0f172a',
          gradientEndColor: '#2563eb',
          gradientDirection: '135deg',
          textColor: '#ffffff',
          overlayOpacity: 55
        }
      }]
    },
    {
      layout: ['small-6', 'small-6'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'card', properties: { title: 'Cutting-Edge Technology', description: 'Thoughtful systems built with modern tools, clear architecture, and room to evolve.', icon: 'microchip', class: 'card' } },
        { type: 'card', properties: { title: 'Award-Winning Team', description: 'Strategists, designers, and engineers working together from the first sketch to launch day.', icon: 'users', class: 'card' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{
        type: 'content',
        properties: { title: 'Built for What Comes Next', uniqueId: '${webPageName}-future', html: '<p>We pair strategy, design, and engineering to create solutions that are useful today and adaptable tomorrow.</p>' }
      }]
    },
    {
      layout: ['small-4', 'small-4', 'small-4'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'card', properties: { title: 'Consulting', description: 'Turn ambitious goals into a focused roadmap your whole team can understand.', icon: 'comments', class: 'card' } },
        { type: 'card', properties: { title: 'Development', description: 'Build reliable digital products with clean design and careful engineering.', icon: 'code', class: 'card' } },
        { type: 'card', properties: { title: 'Support', description: 'Keep momentum going with responsive guidance, maintenance, and improvement.', icon: 'life-ring', class: 'card' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'content', properties: { uniqueId: '${webPageName}-testimonial', html: '<blockquote><p>They transformed our business and gave our team the tools to grow.</p><cite>A satisfied customer</cite></blockquote>' } }]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'button', properties: { name: 'Contact Us Today', link: '/contact-us', class: 'primary large expanded' } }]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'content', properties: { uniqueId: '${webPageName}-footer', html: '<p class="text-center"><small>&copy; 2026 Modern Solutions</small></p>' } }]
    }
  ],
  "agency": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Creative Agency',
          subtitle: 'We build memorable brands and digital experiences.',
          buttonName: 'Start a Project',
          buttonLink: '/contact-us',
          alignment: 'center',
          backgroundColor: '#581c87',
          gradientStartColor: '#581c87',
          gradientEndColor: '#db2777',
          gradientDirection: '225deg',
          textColor: '#ffffff',
          overlayOpacity: 60
        }
      }]
    },
    {
      layout: ['small-6', 'small-6'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'content', properties: { title: 'Who We Are', uniqueId: '${webPageName}-who-we-are', html: '<p>A collaborative team of strategists, designers, and developers focused on meaningful work.</p>' } },
        { type: 'statisticCard', properties: { label: 'Years of Experience', value: 10, icon: 'award', view: 'vertical' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'contentCards', properties: { title: 'Our Portfolio', uniqueId: '${webPageName}-portfolio', html: '<h3>Brand Identity</h3><p>Distinctive systems designed to grow with your organization.</p><hr><h3>Digital Products</h3><p>Useful experiences across web and mobile.</p>', smallCardCount: 1, mediumCardCount: 2 } }]
    },
    {
      layout: ['small-4', 'small-4', 'small-4'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'card', properties: { title: 'Branding', description: 'Positioning, identity, and visual systems that feel unmistakably yours.', icon: 'paint-brush', class: 'card' } },
        { type: 'card', properties: { title: 'Web Design', description: 'Expressive, accessible experiences that turn attention into action.', icon: 'desktop', class: 'card' } },
        { type: 'card', properties: { title: 'Marketing', description: 'Campaigns that connect a clear story with the audiences who need it.', icon: 'bullhorn', class: 'card' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'content', properties: { title: 'Meet the Team', uniqueId: '${webPageName}-team', html: '<p>Good work starts with good people. Our multidisciplinary team works closely with yours from idea to launch.</p>' } }]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'button', properties: { name: 'Let Us Work Together', link: '/contact-us', class: 'primary large expanded' } }]
    }
  ],
  "app-landing": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Get More Done, Wherever You Are',
          subtitle: 'A simple, secure app for focused work on every screen.',
          buttonName: 'Download the App',
          buttonLink: '/download',
          alignment: 'center',
          backgroundColor: '#0f766e',
          gradientStartColor: '#0f766e',
          gradientEndColor: '#0284c7',
          gradientDirection: '90deg',
          textColor: '#ffffff',
          overlayOpacity: 50
        }
      }]
    },
    {
      layout: ['small-6', 'small-6'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'content', properties: { uniqueId: '${webPageName}-everything-in-one-place', html: '<h3>Everything in One Place</h3><p>Bring tasks, conversations, and updates together in a clear workspace.</p>' } },
        { type: 'content', properties: { uniqueId: '${webPageName}-designed-for-focus', html: '<h3>Designed for Focus</h3><p>See what matters now without losing track of what comes next.</p>' } }
      ]
    },
    {
      layout: ['small-4', 'small-4', 'small-4'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'card', properties: { title: 'Secure by Design', description: 'Modern safeguards protect your account and keep private work private.', icon: 'lock', class: 'card' } },
        { type: 'card', properties: { title: 'Fast Everywhere', description: 'Open a project, capture an idea, and get back to work without waiting.', icon: 'bolt', class: 'card' } },
        { type: 'card', properties: { title: 'Refreshingly Simple', description: 'A focused interface makes the everyday essentials easy to find.', icon: 'check-circle', class: 'card' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'button', properties: { name: 'Get the App', link: '/download', class: 'primary large expanded' } }]
    }
  ],
  "services": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Our Services',
          subtitle: 'Expert guidance, thoughtful implementation, and support you can rely on.',
          buttonName: 'Request a Quote',
          buttonLink: '/contact-us',
          alignment: 'center',
          backgroundColor: '#1e3a8a',
          gradientStartColor: '#1e3a8a',
          gradientEndColor: '#0f766e',
          gradientDirection: '135deg',
          textColor: '#ffffff',
          overlayOpacity: 55
        }
      }]
    },
    {
      layout: ['small-4', 'small-4', 'small-4'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'card', properties: { title: 'Consulting', description: 'Clarify the opportunity, align stakeholders, and choose the right next move.', icon: 'lightbulb', class: 'card', linkTitle: 'Explore consulting', link: '/services/consulting' } },
        { type: 'card', properties: { title: 'Implementation', description: 'Move from plan to production with an experienced team beside yours.', icon: 'cogs', class: 'card', linkTitle: 'See our approach', link: '/services/implementation' } },
        { type: 'card', properties: { title: 'Training', description: 'Give your team practical knowledge, confident workflows, and lasting skills.', icon: 'graduation-cap', class: 'card', linkTitle: 'View training', link: '/services/training' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'content', properties: { title: 'What Clients Say', uniqueId: '${webPageName}-client-testimonial', html: '<blockquote><p>Outstanding support from a team that understands our goals.</p></blockquote>' } }]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'button', properties: { name: 'Request a Quote', link: '/contact-us', class: 'primary large expanded' } }]
    }
  ],
  "faq": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Frequently Asked Questions',
          subtitle: 'Quick answers to the questions we hear most often.',
          alignment: 'center',
          backgroundColor: '#334155',
          gradientStartColor: '#334155',
          gradientEndColor: '#0f766e',
          gradientDirection: '90deg',
          textColor: '#ffffff',
          overlayOpacity: 55
        }
      }]
    },
    {
      layout: ['small-6', 'small-6'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'contentAccordion', properties: { title: 'General Questions', uniqueId: '${webPageName}-general-questions', html: '<p>&gt; How do I get started?</p><p>Review our services and contact us to plan your first step.</p><hr><p>&gt; Where are you located?</p><p>We work with customers remotely and on site.</p>' } },
        { type: 'contentAccordion', properties: { title: 'Technical Questions', uniqueId: '${webPageName}-technical-questions', html: '<p>&gt; Is my information secure?</p><p>We use established controls to protect data and access.</p><hr><p>&gt; Can I integrate my existing tools?</p><p>Most established platforms can be connected through standard integrations.</p>' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'button', properties: { name: 'Still Have Questions? Contact Us', link: '/contact-us', class: 'primary large expanded' } }]
    }
  ],
  "landing": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Welcome to Our Site',
          subtitle: 'Everything you need to take the next step with confidence.',
          buttonName: 'Get Started',
          buttonLink: '/contact-us',
          alignment: 'center',
          backgroundColor: '#312e81',
          gradientStartColor: '#312e81',
          gradientEndColor: '#2563eb',
          gradientDirection: '135deg',
          textColor: '#ffffff',
          overlayOpacity: 55
        }
      }]
    },
    {
      layout: ['small-4', 'small-4', 'small-4'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'card', properties: { title: 'Move with Confidence', description: 'A dependable foundation keeps every project on track and every customer connected.', icon: 'rocket', class: 'card' } },
        { type: 'card', properties: { title: 'Designed for People', description: 'A clear, modern experience helps visitors find what matters and take action.', icon: 'wand-magic-sparkles', class: 'card' } },
        { type: 'card', properties: { title: 'Help When You Need It', description: 'Friendly experts are ready with practical answers and a thoughtful next step.', icon: 'headset', class: 'card' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'button', properties: { name: 'Get Started Now', link: '/contact-us', class: 'primary large expanded' } }]
    }
  ],
  "sales": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Big Sale',
          subtitle: 'Limited-time savings on customer favorites.',
          buttonName: 'Shop the Sale',
          buttonLink: '/shop',
          alignment: 'center',
          backgroundColor: '#9f1239',
          gradientStartColor: '#9f1239',
          gradientEndColor: '#ea580c',
          gradientDirection: '225deg',
          textColor: '#ffffff',
          overlayOpacity: 60
        }
      }]
    },
    {
      layout: ['small-6', 'small-6'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'contentCards', properties: { title: 'Featured Picks', uniqueId: '${webPageName}-featured-picks', html: '<h3>The Everyday Essential</h3><p>A beautifully practical favorite, now 20% off.</p><p><strong>Save $24 today</strong></p><hr><h3>The Weekend Upgrade</h3><p>Built for comfort, designed to last, and ready for the road.</p><p><strong>Free shipping included</strong></p>', smallCardCount: 1, mediumCardCount: 2 } },
        { type: 'content', properties: { title: 'Customers Love the Difference', uniqueId: '${webPageName}-customer-reviews', html: '<blockquote><p>The quality caught our attention. The thoughtful details made us come back.</p><cite>Jamie R., verified customer</cite></blockquote><p class="lead">★★★★★ 4.9 out of 5</p>' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'button', properties: { name: 'Shop Now', link: '/shop', class: 'primary large expanded' } }]
    }
  ],
  "dashboard": [
    {
      layout: ['small-12 dashboard-banner-heading', 'small-12 medium-4 dashboard-stat', 'small-12 medium-4 dashboard-stat', 'small-12 medium-4 dashboard-stat'],
      cssClass: 'dashboard-banner',
      widgets: [
        { type: 'content', properties: { uniqueId: '${webPageName}-banner-title', html: '<h2>Business Overview</h2><p class="lead">A focused snapshot of revenue, customers, and fulfillment.</p>' } },
        { type: 'statisticCard', properties: { label: 'Revenue This Month', value: 48250, icon: 'chart-line', iconColor: '#67e8f9', view: 'vertical' } },
        { type: 'statisticCard', properties: { label: 'Active Customers', value: 1284, icon: 'users', iconColor: '#fde68a', view: 'vertical' } },
        { type: 'statisticCard', properties: { label: 'Orders to Fulfill', value: 37, icon: 'truck-fast', iconColor: '#fda4af', view: 'vertical' } }
      ]
    },
    {
      layout: ['small-6', 'small-6'],
      cssClass: 'margin-top-40 dashboard-details',
      widgets: [
        { type: 'content', properties: { title: 'This Week at a Glance', uniqueId: '${webPageName}-week-at-a-glance', html: '<div class="callout success"><h3><i class="fa fa-chart-line"></i> Strongest day: Thursday</h3><p>Revenue was 18% above the previous four-week average.</p></div><ul><li><strong>$12,840</strong> completed orders</li><li><strong>$3,260</strong> average daily value</li><li><strong>68%</strong> returning customers</li></ul>' } },
        { type: 'content', properties: { title: 'Recent Orders', uniqueId: '${webPageName}-recent-orders', html: '<table><thead><tr><th>Order</th><th>Customer</th><th>Status</th></tr></thead><tbody><tr><td>#1048</td><td>Harper Studio</td><td><span class="label success"><i class="fa fa-check"></i> Ready</span></td></tr><tr><td>#1047</td><td>Morgan &amp; Co.</td><td><span class="label warning"><i class="fa fa-box"></i> Packing</span></td></tr><tr><td>#1046</td><td>Northstar Labs</td><td><span class="label success"><i class="fa fa-check"></i> Ready</span></td></tr></tbody></table>' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40 dashboard-activity',
      widgets: [{ type: 'content', properties: { title: 'Latest Activity', uniqueId: '${webPageName}-latest-activity', html: '<ul class="no-bullet"><li><i class="fa fa-box-open"></i><span><strong>9:42 AM</strong> — Order #1048 marked ready to ship</span></li><li><i class="fa fa-user-plus"></i><span><strong>9:18 AM</strong> — New customer account created</span></li><li><i class="fa fa-bullhorn"></i><span><strong>8:55 AM</strong> — Campaign “Spring Forward” reached 10,000 views</span></li></ul>' } }]
    }
  ],
  "about": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'About Us',
          subtitle: 'A clear mission, an experienced team, and a commitment to useful work.',
          alignment: 'left',
          backgroundColor: '#14532d',
          gradientStartColor: '#14532d',
          gradientEndColor: '#0f766e',
          gradientDirection: '180deg',
          textColor: '#ffffff',
          overlayOpacity: 55
        }
      }]
    },
    {
      layout: ['small-6', 'small-6'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'content', properties: { title: 'Our Story', uniqueId: '${webPageName}-our-story', html: '<p class="lead">We started with one simple belief: useful work creates lasting momentum.</p><p>What began as a small group solving hard problems has grown into a collaborative team serving customers with curiosity, craft, and care.</p>' } },
        { type: 'content', properties: { title: 'Our Approach', uniqueId: '${webPageName}-our-approach', html: '<p class="lead">Listen closely. Make thoughtfully. Improve together.</p><p>We bring the right people into the conversation early, replace assumptions with evidence, and leave every project stronger than we found it.</p>' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'button', properties: { name: 'Meet Our Team', link: '/team', class: 'secondary' } }]
    }
  ],
  "contact": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Contact Us',
          subtitle: 'Tell us what you need and our team will get back to you.',
          alignment: 'center',
          backgroundColor: '#1e3a8a',
          gradientStartColor: '#1e3a8a',
          gradientEndColor: '#0369a1',
          gradientDirection: '90deg',
          textColor: '#ffffff',
          overlayOpacity: 55
        }
      }]
    },
    {
      layout: ['small-8', 'small-4'],
      cssClass: 'margin-top-40',
      widgets: [
        {
          type: 'form',
          properties: {
            title: 'Send Us a Message',
            subtitle: 'All fields marked required must be completed.',
            formUniqueId: 'contact-form',
            useCaptcha: true,
            checkForSpam: true,
            buttonName: 'Send Message',
            successMessage: 'Thank you. Your message has been received.',
            fields: [
              { name: 'Name', required: true, value: 'name', type: '', placeholder: 'Your name' },
              { name: 'Email', required: true, value: 'email', type: 'email', placeholder: 'you@example.com' },
              { name: 'How can we help?', required: true, value: 'message', type: '', placeholder: 'Your message' }
            ]
          }
        },
        { type: 'content', properties: { title: 'Other Ways to Reach Us', uniqueId: '${webPageName}-contact-details', html: '<p><strong>Email</strong><br><a href="mailto:hello@example.com">hello@example.com</a></p><p><strong>Phone</strong><br>(555) 555-0123</p>' } }
      ]
    }
  ],
  "portfolio": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Our Work',
          subtitle: 'Selected projects, built around real goals and measurable outcomes.',
          alignment: 'center',
          backgroundColor: '#4c1d95',
          gradientStartColor: '#4c1d95',
          gradientEndColor: '#be185d',
          gradientDirection: '135deg',
          textColor: '#ffffff',
          overlayOpacity: 60
        }
      }]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'contentCards', properties: { title: 'Featured Projects', uniqueId: '${webPageName}-featured-projects', html: '<h3>Project One</h3><p>Challenge, approach, and outcome.</p><hr><h3>Project Two</h3><p>Challenge, approach, and outcome.</p><hr><h3>Project Three</h3><p>Challenge, approach, and outcome.</p>', smallCardCount: 1, mediumCardCount: 3 } }]
    },
    {
      layout: ['small-4', 'small-4', 'small-4'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'card', properties: { title: 'Strategy', description: 'Research and direction that keep the work grounded in a meaningful outcome.', icon: 'compass', class: 'card' } },
        { type: 'card', properties: { title: 'Design', description: 'Flexible visual systems that make every interaction feel connected and clear.', icon: 'palette', class: 'card' } },
        { type: 'card', properties: { title: 'Delivery', description: 'Careful production, launch support, and practical tools for what comes next.', icon: 'check', class: 'card' } }
      ]
    }
  ],
  "blog": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Insights and Updates',
          subtitle: 'Ideas, stories, and practical guidance from our team.',
          alignment: 'center',
          backgroundColor: '#1e293b',
          gradientStartColor: '#1e293b',
          gradientEndColor: '#1d4ed8',
          gradientDirection: '180deg',
          textColor: '#ffffff',
          overlayOpacity: 55
        }
      }]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'contentCards', properties: { title: 'Start Here', uniqueId: '${webPageName}-start-here', html: '<h3>How to Build a More Useful Roadmap</h3><p>Five questions that help teams trade busywork for meaningful progress.</p><p><strong>6 minute read</strong></p><hr><h3>The Details That Make a Launch Feel Effortless</h3><p>A practical checklist for communication, quality, and a confident handoff.</p><p><strong>4 minute read</strong></p><hr><h3>Behind the Scenes: Our Spring Project Sprint</h3><p>Meet the people, decisions, and experiments behind our newest release.</p><p><strong>8 minute read</strong></p>', smallCardCount: 1, mediumCardCount: 3 } }]
    },
    {
      layout: ['small-9', 'small-3'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'blogPostList', properties: { title: 'Latest Posts', blogUniqueId: 'main-blog', view: 'cards', limit: 6, showPaging: true } },
        { type: 'content', properties: { title: 'Explore Topics', uniqueId: '${webPageName}-explore-topics', html: '<ul><li><a href="/blog?category=news">News</a></li><li><a href="/blog?category=tips">Tips</a></li><li><a href="/blog?category=events">Events</a></li></ul>' } }
      ]
    }
  ],
  "team": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Meet the People Behind the Work',
          subtitle: 'A collaborative team bringing different skills and perspectives to every project.',
          buttonName: 'Join Our Team',
          buttonLink: '/careers',
          alignment: 'center',
          backgroundColor: '#0f172a',
          gradientStartColor: '#0f172a',
          gradientEndColor: '#7c3aed',
          gradientDirection: '135deg',
          textColor: '#ffffff',
          overlayOpacity: 55
        }
      }]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40 text-center',
      widgets: [{ type: 'content', properties: { uniqueId: '${webPageName}-team-introduction', html: '<h2>Built on curiosity and care</h2><p class="lead">We work across disciplines, share what we learn, and stay close to the people our work is meant to serve.</p>' } }]
    },
    {
      layout: ['small-4', 'small-4', 'small-4'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'card', properties: { title: 'Alex Morgan', description: 'Chief Executive Officer — Strategy, partnerships, and long-term direction.', icon: 'user-tie', class: 'card' } },
        { type: 'card', properties: { title: 'Sam Rivera', description: 'Design Director — Research, product design, and brand experience.', icon: 'palette', class: 'card' } },
        { type: 'card', properties: { title: 'Jordan Lee', description: 'Technology Lead — Architecture, engineering, and dependable delivery.', icon: 'code', class: 'card' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40 text-center',
      widgets: [{ type: 'button', properties: { name: 'See Open Roles', link: '/careers', class: 'primary large' } }]
    }
  ],
  "pricing": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Choose the Plan That Fits',
          subtitle: 'Clear options, useful features, and room to grow as your needs change.',
          alignment: 'center',
          backgroundColor: '#172554',
          gradientStartColor: '#172554',
          gradientEndColor: '#0891b2',
          gradientDirection: '135deg',
          textColor: '#ffffff',
          overlayOpacity: 55
        }
      }]
    },
    {
      layout: ['small-4', 'small-4', 'small-4'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'card', properties: { title: 'Starter — $19/month', description: 'The essentials for one project or a small team. Includes 3 users, core tools, and email support.', icon: 'seedling', class: 'card', linkTitle: 'Choose Starter', link: '/contact-us?plan=starter' } },
        { type: 'card', properties: { title: 'Growth — $49/month', description: 'More capacity and collaboration for growing teams. Includes 15 users, advanced workflows, and priority support.', icon: 'chart-line', class: 'card', linkTitle: 'Choose Growth', link: '/contact-us?plan=growth' } },
        { type: 'card', properties: { title: 'Scale — Custom', description: 'Flexible services for complex organizations. Includes tailored onboarding, integrations, and dedicated guidance.', icon: 'building', class: 'card', linkTitle: 'Talk to Sales', link: '/contact-us?plan=scale' } }
      ]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'contentAccordion', properties: { title: 'Plan Questions', uniqueId: '${webPageName}-pricing-questions', html: '<p>&gt; Can I change plans later?</p><p>Yes. Move to a different plan as your team and usage change.</p><hr><p>&gt; Is there a setup fee?</p><p>Self-service plans have no setup fee. Tailored onboarding is available for larger teams.</p><hr><p>&gt; How can I cancel?</p><p>Account owners can cancel from settings or contact support for help.</p>' } }]
    }
  ],
  "event": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'The Forward Together Summit',
          subtitle: 'A one-day gathering for practical ideas, new connections, and better next steps.',
          buttonName: 'Reserve Your Seat',
          buttonLink: '/events/register',
          alignment: 'center',
          backgroundColor: '#4c1d95',
          gradientStartColor: '#4c1d95',
          gradientEndColor: '#db2777',
          gradientDirection: '225deg',
          textColor: '#ffffff',
          overlayOpacity: 55
        }
      }]
    },
    {
      layout: ['small-12 medium-4', 'small-12 medium-4', 'small-12 medium-4'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'card', properties: { title: 'October 15', description: 'A full day of ideas, workshops, and new connections.', icon: 'calendar', class: 'card' } },
        { type: 'card', properties: { title: 'City Hall', description: 'Doors open at 8:00 AM with coffee and a light breakfast.', icon: 'location-dot', class: 'card' } },
        { type: 'card', properties: { title: '12 Featured Speakers', description: 'Experienced leaders sharing practical lessons and useful perspectives.', icon: 'microphone', class: 'card' } }
      ]
    },
    {
      layout: ['small-12 medium-7', 'small-12 medium-5'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'content', properties: { title: 'What to Expect', uniqueId: '${webPageName}-event-overview', html: '<p class="lead">A focused day of useful sessions and meaningful conversation.</p><ul><li>Keynotes from experienced community leaders</li><li>Interactive workshops and small-group discussions</li><li>Time to meet peers, partners, and new collaborators</li></ul>' } },
        { type: 'content', properties: { title: 'Plan Your Visit', uniqueId: '${webPageName}-event-details', html: '<p><strong>Doors open:</strong> 8:00 AM<br><strong>Program:</strong> 9:00 AM–4:30 PM<br><strong>Reception:</strong> 4:30–6:00 PM</p><p><a class="button primary radius" href="/events/register">Register now</a></p>' } }
      ]
    }
  ],
  "resource-library": [
    {
      layout: ['small-12'],
      widgets: [{
        type: 'hero',
        properties: {
          title: 'Resources for Your Next Step',
          subtitle: 'Guides, templates, and practical tools gathered in one easy place.',
          alignment: 'center',
          backgroundColor: '#134e4a',
          gradientStartColor: '#134e4a',
          gradientEndColor: '#2563eb',
          gradientDirection: '90deg',
          textColor: '#ffffff',
          overlayOpacity: 55
        }
      }]
    },
    {
      layout: ['small-12'],
      cssClass: 'margin-top-40',
      widgets: [{ type: 'contentCards', properties: { title: 'Featured Resources', uniqueId: '${webPageName}-featured-resources', html: '<h3>Planning Workbook</h3><p>A guided template for turning an ambitious goal into clear decisions and next actions.</p><hr><h3>Readiness Checklist</h3><p>Review the people, systems, and communication needed before launch.</p><hr><h3>Measurement Guide</h3><p>Choose useful outcomes and establish a practical review cadence.</p>', smallCardCount: 1, mediumCardCount: 3 } }]
    },
    {
      layout: ['small-6', 'small-6'],
      cssClass: 'margin-top-40',
      widgets: [
        { type: 'content', properties: { title: 'Popular Guides', uniqueId: '${webPageName}-popular-guides', html: '<ul><li><a href="/resources/project-planning">Project planning essentials</a></li><li><a href="/resources/accessible-content">Writing accessible content</a></li><li><a href="/resources/launch-checklist">Launch readiness checklist</a></li></ul>' } },
        { type: 'content', properties: { title: 'Need Something Specific?', uniqueId: '${webPageName}-resource-contact', html: '<p>Tell us what you are working on and we will help you find the most useful resource.</p><p><a class="button primary radius" href="/contact-us">Ask a question</a></p>' } }
      ]
    }
  ]
};

window.preDesignedTemplateMetadata = {
  ...(window.fileBasedTemplateMetadata || {}),
  "landing": { category: "marketing" },
  "modern-long": { category: "marketing" },
  "app-landing": { category: "marketing" },
  "sales": { category: "marketing" },
  "event": { category: "marketing" },
  "agency": { category: "company" },
  "services": { category: "company" },
  "portfolio": { category: "company" },
  "about": { category: "company" },
  "team": { category: "company" },
  "contact": { category: "company" },
  "pricing": { category: "company" },
  "dashboard": { category: "account" },
  "faq": { category: "support" },
  "blog": { category: "content" },
  "resource-library": { category: "content" }
};
