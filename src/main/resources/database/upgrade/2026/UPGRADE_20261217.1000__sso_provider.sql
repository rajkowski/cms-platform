-- Copyright 2026 Matt Rajkowski (https://github.com/rajkowski), Licensed under the Apache License, Version 2.0 (the "License").

UPDATE site_properties SET property_value = 'SSO' WHERE property_name = 'oauth.provider' AND property_value = 'None';
