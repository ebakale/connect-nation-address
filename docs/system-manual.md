# ConEG National Digital Services Platform - Comprehensive Manual

## Table of Contents
1. [System Overview](#system-overview)
2. [Module Architecture](#module-architecture)
3. [User Roles and Permissions](#user-roles-and-permissions)
4. [Core Workflows](#core-workflows)
5. [Feature Descriptions](#feature-descriptions)
6. [Administrator Guide](#administrator-guide)
7. [User Guides by Role](#user-guides-by-role)
8. [Technical Documentation](#technical-documentation)
9. [Troubleshooting](#troubleshooting)

---

## System Overview

The ConEG National Digital Services Platform is a comprehensive digital platform designed to modernize address management, emergency response, and postal delivery services in Equatorial Guinea. This unified system consists of four tightly integrated modules that work synergistically to provide enhanced public services, emergency response coordination, postal delivery management, and data-driven urban planning capabilities.

### Platform Name
**ConEG** - Connect Equatorial Guinea, symbolizing the connection between citizens, government services, and modern digital infrastructure.

### Core Mission
- **Standardized Addressing**: Create a universal, structured address system for Equatorial Guinea
- **Emergency Response**: Enable rapid, accurate emergency service dispatch
- **Economic Development**: Facilitate e-commerce, deliveries, and location-based services
- **Urban Planning**: Provide data foundation for infrastructure development
- **Digital Government**: Support smart city initiatives and IoT integration

---

## Module Architecture

### 1. NAR (National Address Registry) Module
The official government-maintained registry of all verified addresses in Equatorial Guinea.

**Purpose**: Authoritative source of truth for national addresses
**Managed By**: Field Agents, Verifiers, Registrars, NAR Admins
**Access Level**: Government officials and authorized personnel

**Core Features**:
- Multi-stage address verification workflow
- GPS-based location capture with coordinate validation
- Unified Address Code (UAC) generation
- Photo evidence and documentation management
- Duplicate detection and quality assurance
- Geographic scope-based access control
- Auto-publishing based on address type
- Public API for partner integration
- Business address registration and directory

**Address Creation Pathways**:

**Pathway 1: Field Agent Workflow**
1. **Draft Creation** - Field agents capture new addresses with GPS and photos
2. **Verification** - Verifiers validate quality and accuracy
3. **Approval** - Registrars review and approve
4. **Auto-Publication** - Non-residential addresses auto-published; residential addresses remain private

**Pathway 2: Citizen Request Workflow (Authenticated Only)**
1. **Citizen Request** - Citizens submit address creation requests via authenticated Citizen Portal
2. **Rule check** - A reviewer can check the request against clear rules; the result helps them decide and never approves or rejects anything
3. **Review** - A verifier, registrar or administrator reviews every request
4. **Approval** - Only verifiers, registrars and administrators (including NDAA administrators) can approve; the address is published based on its type
5. **Notification** - Citizens receive approval notification
   
**⚠️ Important**: Address request submission requires authentication and is only available in the Citizen Portal, not the Public Portal.

#### Business Address Subsystem
The NAR module includes comprehensive business address management:

**Business Categories**:
- `retail` - Retail shops and stores
- `restaurant` - Restaurants and food service
- `healthcare` - Medical facilities and pharmacies
- `education` - Schools and training centers
- `government` - Government offices and services
- `financial` - Banks and financial institutions
- `hospitality` - Hotels and accommodation
- `professional` - Professional services (legal, accounting)
- `industrial` - Manufacturing and warehouses
- `religious` - Churches and religious centers
- `entertainment` - Entertainment venues
- `transportation` - Transport services
- `utilities` - Utility providers
- `nonprofit` - NGOs and charitable organizations
- `other` - Other business types

**Business Address Types**:
- `COMMERCIAL` - Commercial/retail establishments
- `HEADQUARTERS` - Company headquarters
- `BRANCH` - Branch offices
- `WAREHOUSE` - Storage and distribution
- `INDUSTRIAL` - Industrial facilities
- `GOVERNMENT` - Government buildings

### 2. CAR (Citizen Address Repository) Module
Citizen-managed address declarations where residents can register their home and work addresses.

**Purpose**: Personal address management and residency verification
**Managed By**: Citizens with government verification
**Access Level**: Public (with authentication)

**Core Features**:
- Self-declaration of residence addresses
- Link to verified NAR addresses via UAC
- Multi-address support (primary, secondary)
- People in my care (dependents)
- Auto-approval for verified NAR addresses
- Verification request workflow
- Privacy-protected personal information (PRIVATE, REGION_ONLY, PUBLIC)
- Address book management
- QR code generation for address sharing

**Verification Statuses**:
- `SELF_DECLARED` - Initial citizen declaration
- `CONFIRMED` - Verified by authorities or auto-approved via NAR link
- `REJECTED` - Verification denied
- Note: System automatically approves declarations linked to verified NAR addresses via `trigger_auto_approve_citizen_address()`

**People in My Care**:
- Children and others who depend on a citizen (minors, adult students, adults with a disability, elderly parents)
- They live at the citizen's home address and move with them

### 3. Emergency Management Module
Real-time incident management and dispatch coordination for police and emergency services.

**Purpose**: Rapid emergency response with precise location coordination
**Managed By**: Police Dispatchers, Supervisors, and Field Operators
**Access Level**: Law enforcement and emergency services

**Core Features**:
- Real-time incident reporting and tracking
- Intelligent unit dispatch and assignment
- GPS-based location verification
- Encrypted sensitive incident data
- Backup request and coordination
- Response time tracking and analytics
- Multi-unit communication hub
- Performance metrics and SLA monitoring

**Incident Workflow**:
1. **Report** - Citizen reports emergency
2. **Classify** - System categorizes and prioritizes
3. **Locate** - Nearest UAC identified
4. **Dispatch** - Units assigned (status auto-updates to 'dispatched')
5. **Track** - Real-time response monitoring
6. **Resolve** - Incident closure and documentation

---

## User Roles and Permissions

The system implements 20+ distinct roles organized by module with verification domain scoping for flexible permission management.

### NAR (National Address Registry) Roles

#### 1. Field Agent
**Purpose**: Capture new addresses in the field with evidence

**Permissions**:
- ✅ Submit addresses via address_requests table (pending status)
- ✅ Upload photos and supporting documents
- ✅ View own submissions, with the decision and its reason
- ✅ Access offline capture tools
- ✅ View addresses within geographic scope
- ❌ Cannot directly create verified addresses
- ❌ Cannot verify or publish addresses

**Geographic Scope**: District-level assignment
**Primary Dashboard**: `/dashboard?view=field-visits` (My round) and `?view=capture-address` (New address)

#### 2. Verifier (Unified)
**Purpose**: Quality assurance and address/residency validation

The verifier role uses **verification domain scope** to determine capabilities:
- `verification_domain: 'nar'` - NAR address verification only
- `verification_domain: 'car'` - CAR/residency verification only
- `verification_domain: 'both'` - Both NAR and CAR verification

**Permissions (NAR Domain)**:
- ✅ Review and verify draft addresses
- ✅ Set verified=true via approve_address_request()
- ✅ Access photo evidence
- ✅ Flag addresses for review
- ✅ Create quality reports
- ❌ Cannot publish, withdraw, merge or delete addresses

**Permissions (CAR Domain)**:
- ✅ Review citizen address declarations
- ✅ Verify residency claims
- ✅ Update citizen_address status via set_citizen_address_status()
- ✅ Access residency verification requests
- ✅ Review supporting documentation

**Geographic Scope**: Province-level access
**Primary Dashboard**: `/dashboard?view=verification-queue` and `?view=residency-verification`

#### 3. Registrar
**Purpose**: Final approval and publication authority

**Permissions**:
- ✅ All Verifier permissions (both NAR and CAR)
- ✅ Publish and withdraw addresses (`set_address_public()`; never homes)
- ✅ Merge two addresses of one place (`merge_addresses()`) and delete unused ones (`delete_unused_address()`)
- ✅ Manage provincial address hierarchy
- ✅ Override verification decisions
- ✅ Generate official reports
- ✅ Approve address requests (includes verification + auto-publication)

**Geographic Scope**: Province-level authority
**Primary Dashboard**: the verifier's pages, plus `/dashboard?view=address-corrections` and `?view=address-publishing`

#### 4. NAR Admin (NDAA Admin)
**Purpose**: System administration and national oversight

**Permissions**:
- ✅ See the waiting work of every region and who can do it
- ✅ Manage the accounts of registry staff
- ✅ See figures and quality of the registry
- ❌ Does not decide requests, and has no technical tools (system administrator)

**Geographic Scope**: National-level access
**Primary Dashboard**: `/dashboard?view=registry-team`

#### Registry corrections and residency visits (migration `20270118120000`)

- **Merging** moves people, homes, businesses, mail and the rest to the address that stays, in one step, and records the removed code in `address_removals`; `resolve_address_code()` keeps leading the old code to the address that stays. Pairs marked as different places (`address_pairs_checked`) are not proposed again.
- **An address in use cannot be deleted**: the trigger `keep_addresses_in_use` refuses it, also outside the app.
- **Residency requests**: `request_residency_visit()` creates a `home_visits` row for the area's field agents. A refusal or a request for another document needs a reason (trigger `residency_needs_reason`).

### CAR (Citizen Address Repository) Roles

#### 5. Citizen
**Purpose**: Personal address management and address request submission

**Permissions**:
- ✅ **Submit address creation requests** (via authenticated Citizen Portal only)
- ✅ Declare residence addresses (CAR)
- ✅ Request address verification
- ✅ Manage address book (primary/secondary)
- ✅ Manage the people in their care
- ✅ Search verified NAR addresses (via Public or Citizen Portal)
- ✅ Generate QR codes for addresses
- ✅ View verification status
- ✅ Set privacy preferences (PRIVATE, REGION_ONLY, PUBLIC)
- ❌ Cannot access other citizens' data
- ❌ Cannot submit address requests via Public Portal

**Geographic Scope**: Own addresses only
**Primary Portal**: Citizen Portal (`/citizen-portal`)

#### 6. CAR Admin
**Purpose**: CAR module administration

**Permissions**:
- ✅ Full CAR module access
- ✅ Manage person records
- ✅ Merge duplicate persons
- ✅ Access address history
- ✅ Review all citizen addresses
- ✅ Update address status
- ✅ Verify residency claims
- ✅ Access CAR analytics

**Geographic Scope**: National or regional
**Primary Dashboard**: Unified Dashboard → CAR Admin view

### Emergency Management Roles

#### 7. Emergency Dispatcher (police_dispatcher)
**Purpose**: Works in the dispatch centre shared by police, fire brigade and ambulances: emergency call handling, unit dispatch, and backup request coordination

**Permissions**:
- ✅ Receive and process emergency calls
- ✅ Create and categorize incidents
- ✅ Dispatch units to incidents
- ✅ Monitor real-time unit status
- ✅ Coordinate multi-unit response
- ✅ Access verified address data
- ✅ Send messages to one unit or to all units on duty
- ✅ **Backup Requests - Coordinator Actions**:
  - Send the unit once the supervisor approves
  - Send a unit at once when lives are at risk; the supervisor reviews it afterwards
- ❌ Cannot approve or deny backup requests (supervisor only)
- ❌ Cannot see police evidence or a service's private notes
- ❌ Cannot modify backup request priority (supervisor only)

**Geographic Scope**: Dispatch center jurisdiction
**Primary Dashboard**: Police Dashboard (`/police`)

#### 8. Responder (police_operator)
**Purpose**: Field response and incident handling, for crews of every service: police, fire brigade and ambulances. The role keeps its database name, `police_operator`; `user_roles.service` says which service (empty means police), and screens show it as police officer, firefighter or ambulance crew. Responders see only incidents their service attends, and the caller's name and phone only while the incident is open.

**Permissions**:
- ✅ View assigned incidents
- ✅ Update incident status
- ✅ Request backup support
- ✅ Submit field reports
- ✅ Access incident navigation
- ✅ View unit assignments
- ❌ Cannot dispatch or assign incidents

**Geographic Scope**: Assigned patrol area
**Primary Dashboard**: Police Dashboard (`/police`)

#### 9. Service Supervisor (police_supervisor)
**Purpose**: One per service: police, fire brigade or ambulances (`user_roles.service`; empty means police). Sees only the incidents, units and staff of that service. Tactical oversight, unit management, and backup request approval authority

**Permissions**:
- ✅ Monitor all incidents in jurisdiction
- ✅ Review unit performance
- ✅ Generate operational reports
- ✅ Reassign units as needed
- ✅ Access analytics dashboard
- ✅ Manage unit structures
- ✅ **Backup Requests - Full Authority**:
  - All coordinator actions (acknowledge, en route, on scene)
  - Approve requests to send units of their own service, whichever service asked
  - Deny backup requests (with reason)
  - Modify backup request priority
  - Handle escalated requests from dispatchers

**Geographic Scope**: One city or region, or the whole country (see below)
**Primary Dashboard**: Police Dashboard → Supervision (`/police?tab=supervision`): Today (backup waiting for a decision, map with units, the area's units with their lead's phone and passing an incident on or writing to the unit, open incidents) and Performance (one period, one row per unit). **Units & staff** (`/units-profiles`) has the list of units (members and lead) and the list of people with their phone and unit

#### 10. Dispatch Centre Manager
**Purpose**: Runs the shared dispatch centre. Stored as `police_supervisor` with service `centre`; only a system administrator can appoint one.

**Permissions**:
- ✅ See the incidents of all three services, without the caller's details, notes or evidence
- ✅ Decide backup requests nobody answered in 5 minutes, or that a dispatcher escalated
- ✅ See which dispatchers are on duty and their open cases; pass cases from one to another who covers the city (`reassign_incidents()`)
- ✅ Send messages to one or all of their dispatchers, and see who read them
- ✅ See the centre's figures (call to first unit sent, late backup) and closed incidents
- ✅ See who opened the protected details of a call, not the details
- ✅ Manage dispatcher accounts
- ❌ Cannot dispatch, change status, merge incidents or manage units

**Geographic Scope**: One city or region, or the whole country
**Primary Dashboard**: Police Dashboard → Dispatch centre (`/police?tab=centre`): Now, Dispatchers, Results and Access

#### 11. Country-wide Police Supervisor
**Purpose**: A police supervisor whose scope is the whole country. This replaces the former Police Admin role: the police module now has three roles (officer, dispatcher, supervisor).

**Permissions**: everything a police supervisor can do, in every city, plus:
- ✅ Manage police staff: give, change and remove the officer, dispatcher and supervisor roles (no other roles)
- ✅ View the police audit log
- ✅ Reassign incidents in any city

**Geographic Scope**: National (role scope `national`)
**Primary Dashboard**: Police Dashboard → Supervision (`/police?tab=supervision`), with the Audit log section; police staff accounts are on Units & staff → Accounts (`/units-profiles?tab=accounts`)

### Administrative Roles

#### 12. Admin (System Admin)
**Purpose**: Full system administration

**Permissions**:
- ✅ All system permissions across all modules
- ✅ Every account: create, roles, area, password, delete
- ✅ System status

**Geographic Scope**: National
**Pages**: Administration → Accounts (`/dashboard?view=accounts`), System status (`/dashboard?view=system-status`) and Team (`/dashboard?view=registry-team`)

#### Unused roles
`partner`, `auditor`, `data_steward`, `support`, `moderator` and `property_claimant` still exist in the database but open no page of their own. The app no longer gives them; Accounts lists anyone who still holds one so it can be taken away.

### Role Metadata and Scoping

Roles support additional metadata for fine-grained access control:

**Geographic Scope Types**:
- `national` - Full country access
- `province` - Province-level restriction
- `city` - City-level restriction
- `district` - District-level restriction

**Verification Domain Scope** (for verifiers):
- `nar` - NAR address verification
- `car` - CAR/residency verification
- `both` - Both domains

**Unit Scope** (for police roles):
- Assigned emergency unit ID
- Unit role (lead, member)

---

## Core Workflows

### Unified Address Request Workflow

The system provides a unified flow for all address-related requests:

```
1. USER INITIATES REQUEST
   ↓
   - User accesses Unified Address Request
   - Chooses request type:
     a) Declare existing address (CAR)
     b) Register business at existing address
     c) Request new address creation (NAR)
   
2. ADDRESS LOOKUP (Step 1)
   ↓
   - Search by UAC code
   - Search by location/map
   - Browse verified addresses
   - If found → proceed to declaration
   - If not found → create new address request

3. DECLARATION/REGISTRATION (Step 2)
   ↓
   For CAR Declaration:
     - Select primary or secondary
     - Choose the whole building or one home in it (BUILDING or UNIT)
     - For a home in a building, give the floor and door (e.g. 3-B)
     - Submit declaration
   
   For Business Registration:
     - Provide business details
     - Select business category
     - Add contact information
     - Specify operating hours
     - Submit for approval

4. AUTO-APPROVAL CHECK
   ↓
   - CAR: If UAC exists in verified NAR → auto-approve to CONFIRMED,
     except a home in a building that is not approved yet, or where someone
     else is or was registered: a reviewer of the area decides
   - Business: Requires manual review
   - NAR request: Standard verification workflow

5. COMPLETION
   ↓
   - User notified of status
   - Address linked to profile
   - Available for official use
```

### NAR Address Creation Workflow

#### Pathway 1: Field Agent Address Submission
```
1. FIELD CAPTURE (Field Agent)
   ↓
   - Visit physical location
   - Capture GPS coordinates (latitude, longitude)
   - Take multiple photos (building, street, landmarks)
   - Record address details (street if it has a name, neighbourhood, landmark, building)
   - Submit to address_requests table (status: pending)

2. VERIFICATION (Verifier)
   ↓
   - Review photo quality and evidence
   - Validate GPS accuracy
   - Check for duplicates via check_address_duplicates()
   - Verify address completeness
   - Approve via approve_address_request() → sets verified=true
   - Or flag for corrections

3. AUTO-PUBLICATION (System)
   ↓
   - Address type checked:
     - Non-residential (business, government, landmark) → public=true
     - Residential → public=false
   - UAC generated via generate_unified_uac_unique()
   - Address visible based on public status

4. AVAILABILITY
   ↓
   - Public addresses visible in search
   - Available via API
   - QR code generation enabled
   - Integration with CAR and Emergency modules
```

**SLA**: 48 hours from capture to publication

#### Pathway 2: Citizen Address Request
```
1. CITIZEN REQUEST SUBMISSION (Authenticated Citizen Portal Only)
   ↓
   - Citizen logs into Citizen Portal (authentication required)
   - Accesses address request form (for the building: floor and door are
     given later, when declaring the home)
   - Picks the building on the map if it already has a code (blue markers);
     no second request is needed
   - Provides GPS coordinates or address details
   - Uploads optional documentation (kept private: only the requester and the
     reviewers of the area can open it, the latter while it is undecided)
   - Submits request (status: pending)

2. RULE CHECK (reviewer runs it; System)
   ↓
   - Street or landmark, town, region and country given
   - GPS position inside Equatorial Guinea, and on the island or
     mainland of the region given (Bioko, mainland, Annobón)
   - Possible duplicates (check_address_duplicates())
   - A reason or description given
   - Result: "Nothing found", "Needs a closer look" or "Problem found",
     with each check listed. The request stays pending: the check never
     approves, rejects or flags it. No AI service is used.

3. REVIEW (Verifier, registrar or administrator - every request)
   ↓
   - Review flagged requests
   - Validate accuracy and quality
   - Approve, reject, or request corrections
   - Add reviewer notes

4. APPROVAL & AUTO-PUBLICATION
   ↓
   - Registrar final review (optional)
   - approve_address_request() called
   - Auto-publishing based on address type:
     - Non-residential → public=true
     - Residential → public=false
   - UAC generated
   - Citizen notified

5. AVAILABILITY
   ↓
   - Address in registry
   - Citizen can link to CAR
   - Available for official purposes
```

**SLA**: 5 business days for citizen requests

### Business Address Registration Workflow

```
1. BUSINESS REQUEST INITIATION
   ↓
   - User selects "Register Business Address"
   - Chooses existing address or requests new
   - Provides business information:
     - Organization name
     - Business category
     - Business address type
     - Registration/tax numbers
     - Contact details
     - Operating hours
     - Services offered

2. ADDRESS SELECTION/CREATION
   ↓
   - If existing address:
     - Link business to existing UAC
     - Create organization_addresses record
   - If new address:
     - Submit NAR address request
     - Include business metadata in verification_analysis

3. VERIFICATION
   ↓
   - Verifier reviews business request
   - Validates business information completeness
   - Checks organization_name and business_category required
   - Institutions: check the document showing the person may represent them
   - approve_organization_request() handles both:
     - Address approval, or the floor and door in a registered building
       (no new code)
     - Organization record creation

4. AUTO-PUBLICATION
   ↓
   - Business addresses always set public=true
   - Available in Business Directory
   - Searchable by public

5. DIRECTORY LISTING
   ↓
   - Business appears in public directory
   - Filterable by category, location
   - Contact info displayed (if show_contact_info=true)
   - Operating hours shown
```

### CAR Address Declaration Workflow

#### Citizen Residency Registration
```
1. SELF-DECLARATION (Citizen)
   ↓
   - Login to citizen portal
   - Search for NAR verified address
   - Declare as primary or secondary residence
   - For an apartment, give the floor and door
   - Select privacy level (PRIVATE, REGION_ONLY, PUBLIC)
   - Submit declaration
   - Status: SELF_DECLARED

2. AUTO-APPROVAL CHECK (System)
   ↓
   - Trigger: trigger_auto_approve_citizen_address()
   - Checks if UAC exists in verified NAR addresses
   - If verified NAR match found → Auto-approve to CONFIRMED
   - A home in a building waits for a reviewer when it is not approved yet, or
     when someone else is or was registered in it
   - If no match → Status remains SELF_DECLARED
   - Event logged via log_auto_approval_event()

3. MANUAL VERIFICATION (If not auto-approved)
   ↓
   - CAR verifier reviews declaration
   - Cross-reference with NAR data
   - Validate residency claim  
   - Approve or reject with reason
   - Status: CONFIRMED or REJECTED

4. CONFIRMED ADDRESS
   ↓
   - Citizen receives confirmation
   - Address added to citizen profile
   - Can be used for official purposes
   - QR code generated for sharing
   - Privacy settings applied
```

**SLA**: Instant for auto-approved, 5 business days for manual verification

### Emergency Response Workflow

#### Critical Incident Management
```
1. INCIDENT REPORT
   ↓
   - Emergency call received
   - System captures: type, location, priority
   - Location verified using NAR address
   - Reporter information encrypted
   - Incident created with unique ID (INC-YYYY-XXXXXX)
   - incident_uac generated

2. CLASSIFICATION (Dispatcher)
   ↓
   - Categorize incident type
   - Assign priority level (1 = most urgent, 5 = least)
   - Identify required resources
   - Locate nearest UAC address
   - Calculate proximity to available units

3. DISPATCH (Dispatcher)
   ↓
   - Select optimal unit(s)
   - Assign incident to unit (updates assigned_units array)
   - auto_update_incident_status() trigger fires
   - Status automatically changes to 'dispatched'
   - dispatched_at timestamp set
   - Unit notified via notify-unit-assignment

4. FIELD RESPONSE (Police Operator)
   ↓
   - Navigate to location using UAC
   - One button for each step: on the way → on scene → finished (`unit_step()`)
   - Ask for backup in two taps if needed (`process-backup-request`)
   - Submit field updates

5. RESOLUTION
   ↓
   - The incident resolves when its last unit finishes; the unit is free again
   - resolved_at timestamp set
   - Calculate response time metrics
   - Notify reporter (if applicable)
   - Archive incident data
```

#### Fire Brigade and Ambulances

Police, fire brigade and ambulance units are dispatched from the same dispatch centre.

- **Services**: every unit has a service (`emergency_units.service`: `police`, `fire` or `ambulance`) and a type of unit for that service (fire engine, rescue unit, water tanker, fire command; ambulance, advanced life support ambulance, rapid medical car). Units that existed before services were added are police units. Every new unit needs a city from the place list, within the area of the supervisor creating it; its region follows from the city. The database checks this (`check_unit_place()`).
- **Suggested units**: when a dispatcher assigns units, the services the emergency calls for come first: fire brigade and ambulances for a fire or a rescue, ambulances for a medical call, ambulances and police for an accident, all three for a natural disaster, police otherwise. Any unit can still be sent.
- **Crews**: field crews of every service use `police_operator` with their service in `user_roles.service`; supervisors likewise with `police_supervisor`.
- **Who sees an incident**: dispatchers, and the services attending it (`emergency_incidents.services`, worked out from the type and the units sent). The database applies this, not only the screens.
- **Dangers to the crews** (`hazards`: weapon, fire, gas, contagion, trapped) and shared notes are visible to every service attending. Other notes stay within the service; evidence is police only.
- **Command at the scene**: fire brigade for fires and rescues, and for accidents with fire or people trapped; police for crimes and other accidents. Medical decisions always belong to the medical crew.
- **Backup**: decided by a supervisor of the service that sends the unit who covers the incident's place (town, region or whole country); the dispatchers who cover it are told too, and see the case until the backup is sent, whoever has it. The approval goes to the dispatcher who has the case or, if they are off duty, to those on duty. After 5 minutes without an answer the centre manager of that place may also decide (`escalate_unanswered_backup()`, every minute with `pg_cron`).
- **Shifts**: staff pages give a sign of life every minute (`duty_heartbeat()`); signing out ends the shift (`end_duty()`). After 5 minutes without one, a person counts as off duty. A new report goes to the dispatcher on duty who covers the city and has the fewest open cases (`pick_dispatcher()`); with nobody on duty it stays unassigned and every dispatcher of the city sees it.
- **Emergency button** (`officer_alert()`): field staff press it twice; it opens a priority 1 incident (`is_officer_down`) at their position, or the unit's last one, and tells the dispatchers on duty who cover the place (all who cover it when none is on duty), the supervisors of their service and the centre manager. Pressed again within 30 minutes, it updates the same incident. Warnings reach open screens only: there are no push notifications.
- **Taking a call**: three steps (what, where, which units). The incident is saved before the third, so a call that is cut is not lost. The type presets the priority; notes and the caller's details are optional.
- **Reports from the app or website** (`src/components/emergency-report`, the same on `/citizen/emergency` and `/emergency`): what, where, send. `process-emergency-alert` presets the priority by type and works out the town with `dispatch_place()`: the report's own town, or the nearest one with a dispatcher; the real town is then added to the place text. `announce_incident()` notifies the dispatcher given the report, or every dispatcher and centre manager covering the town when nobody is on duty, and the page then asks the person to telephone. The phone names its report (`reportId`), so sending it again does not make a second incident. `report_progress()` gives the holder of that id the number and the step, for two days, without an account. `notify-emergency-operators` is no longer used.
- **Unit steps** (`unit_step()`): the crew, or a dispatcher when they report by radio, moves a unit from on the way to on scene to finished. The function records the time and the log entry in `emergency_incidents.unit_progress`, only moves forward, and ignores a repeated step. The incident resolves when its last unit finishes. The reporter is told through the `notifyStatus` action.
- **Unit status**: follows the incidents on its own (sent, on the way, on scene, free; `refresh_unit_status()`). Crews set only free, busy, out of service or off duty, and may change nothing else of their unit (`limit_crew_unit_changes()`). Their position is shared every minute while ConEG is open and they are on duty.
- **Unit's page** (`/police?tab=field`, the same for crew and leads; `/field` on the phone): current incident with its next step, backup in two taps (`process-backup-request`), colleagues and messages with the centre (`unit-communications`). Unit status is shown to the lead, or to everyone when the unit has no lead. Someone in several units chooses one. Backup asked for with no open incident goes to the dispatcher as a priority 1 message.
- **Performance**: an incident counts for every unit that attended it; arrival time runs from the first unit sent to each unit's arrival, shown as a median (`src/lib/unitPerformance.ts`).
- **Dispatcher's page** (`/police?tab=dispatch`): one page with the incidents in the order they need attention (officer in danger, no unit, approved backup, under way), the map, free units and messages. Messages to units go through `unit-communications` with `to_unit_ids`. Approved backup becomes `fulfilled` when a unit of that service is added (`mark_backup_sent()`).
- **Dispatch time**: `dispatched_at` is the time of the first unit sent and does not change when units change later (`keep_dispatch_time()`).

#### Several Reports of One Emergency (Merging)

When several people report the same emergency, the reports are merged into one incident.

- **Possible duplicates**: open reports of the same type within 500 m and 30 minutes of each other are marked "Possible duplicate" in the incident list, and listed in the incident's details (`possible_duplicate_incidents()`).
- **Merging** (dispatchers, supervisors and administrators; `merge_incidents()`): the extra report (the duplicate) is closed as merged and points to the main incident (`merged_into_id`). Its units move to the main incident, which keeps the more urgent priority. Its caller details, message and location stay on it and are listed under the main incident. Its reporter is told and from then on receives the main incident's status updates. A report into which others were merged cannot itself be merged away; merge the other incident into it instead.
- **Undo** (`unmerge_incident()`): while the main incident is open, the report reopens with its previous status and units; units that came with it leave the main incident.
- **History**: each merge and undo is recorded in `emergency_incident_merges` and in both incidents' activity logs. A merged report cannot be changed (status, units, priority) until the merge is undone; notes can still be added.

**SLA**: 
- Critical incidents: 3 minutes response
- High priority: 8 minutes response  
- Standard: 15 minutes response

---

## Feature Descriptions

### Unified Address Code (UAC) System

**Format**: `[COUNTRY]-[REGION]-[CITY]-[SEQUENCE][CHECK]`
- Example: `GQ-BN-MAL-001A00-XY`
- Country codes: GQ (Equatorial Guinea), AO (Angola), CM (Cameroon), etc.
- Region codes: BN (Bioko Norte), BS (Bioko Sur), LI (Litoral), etc.
- City codes: MAL (Malabo), BAT (Bata), EBE (Ebebiyín), etc.
- Sequential: Unique 6-character alphanumeric
- Check digits: 2-character validation

**Generation**: Automatic upon address approval via `generate_unified_uac_unique()`
**Uniqueness**: Guaranteed at national level via `uac_sequence_counters` table
**Persistence**: Never reused, archived on deletion

**Where the format comes from**: only the first two parts follow an ISO standard: the country code (`GQ`, ISO 3166-1) and the region code (`BN`, ISO 3166-2:GQ). The town letters, the number and the check letters are this system's own; no ISO standard prescribes an address code.

### Short Address Codes (to say aloud)

Every address also has a short code, e.g. `MAL-4821-7`, that is easy to say on the phone: "Malabo · 48 21 · 7".

**Format**: `[TOWN]-[NUMBER]-[CHECK]`
- Town: the three letters of the full code (`MAL`, `BAT`, `EBE`…)
- Number: four random digits, never starting with 0; when a town has used two thirds of them, its new codes get five digits
- Check: one digit (Damm algorithm) that catches any single wrong digit and any two swapped neighbouring digits

**Rules**:
- The full code stays the official one (records, exports, the API); the short code is an alias of it
- Given automatically with the full code, and to every address that existed before
- Never changes and is never given to another address, even if the address is deleted (table `address_short_codes`)
- If the full code is ever corrected, the short code follows it

**Where it is accepted**: every address search, the citizen address lookup, the emergency call form, postal recipient pickers and postal bulk import. It can be typed with or without dashes and spaces, in any case, or with the town's name instead of its letters (`Malabo 4821-7`). A short code finds a private address exactly as its full code does; a code with a wrong digit finds nothing, and the search says a digit is wrong.

**Where it is shown**: next to the full code on address cards and details, search results, the citizen app's address list, postal order destinations and labels, and shared address messages. The public search API returns it as `shortCode`.

**Database**: `resolve_address_code(text)` gives the full code for a full or short code; `normalize_address_short_code(text)` writes a short code the standard way (null if it is not one or a digit is wrong); `address_short_codes_for(text[])` gives the short codes of a list of full codes.

### Auto-Publishing Policy

Upon address approval, the system automatically sets publication status:

**Public (public=true)**:
- Business addresses
- Commercial addresses
- Government addresses
- Landmark addresses
- Institutional addresses
- Industrial addresses
- Public service addresses

**Private (public=false)**:
- Residential addresses
- All other address types

This eliminates manual publishing steps while respecting residential privacy.

### Multi-Language Support
- **Spanish** (es) - Primary language
- **French** (fr) - Secondary language  
- **English** (en) - International support
- **Auto-detection**: Browser language preference
- **User override**: Manual language selection
- **Translation Management**: Runtime fixes via translation_fixes table

### Map Integration with Fallback

**Primary**: Google Maps
- Every map and route opens inside ConEG: one map window for a place, and a
  route screen with distance, time and steps
- "Open in navigation app" on the route screen hands over to Apple Maps
  (iPhone) or Google Maps, for spoken guidance

**Fallback**: OpenStreetMap / Leaflet
- Automatic activation when Google Maps billing not enabled
- Transparent failover to users
- Warning banner displayed
- Places are shown on OSM, but routes need Google Maps and a connection

**Universal Map Components**:
- `UniversalFieldMap` - Field capture with fallback
- `UniversalLocationMap` - Location display with fallback
- `UniversalLocationPicker` - Location selection with fallback

### Offline Capabilities
- Offline address capture (Field Agents)
- Offline incident reporting (Police Operators)
- Offline map viewing (cached tiles)
- Automatic synchronization when online
- Conflict resolution on sync
- Local authentication (encrypted IndexedDB)

### QR Code Integration
- Generate QR codes for any verified address
- Scan QR codes to view address details
- Share addresses via QR code
- Print QR codes for physical display
- Emergency access via QR scan

### Photo Evidence Management
- Secure cloud storage (Supabase Storage)
- Verifiers check photos by eye on the verification screen (click to open full size)
- Automatic compression and optimization
- Multiple photos per address (min 3)
- Photo viewer with zoom and gallery
- Privacy protection for sensitive images

### Business Directory
- Public searchable business listings
- Filter by category, location, services
- Operating hours display
- Contact information (configurable visibility)
- Map integration
- Expandable card detail view

### People in My Care

Citizens list the people who depend on them under Addresses → People in my care (this replaced household groups).

- **Who**: a minor, an adult student, an adult with a disability, an elderly parent or another adult dependent.
- **What is recorded**: name, date of birth, relationship, gender (optional), and for adults the reason they depend on the citizen (for students, until when), plus an optional note. Under-18s are always minors; adults need a reason. No identity numbers are asked for: birth certificate, health card, disability certificate, school and university numbers are no longer stored, and those stored before were erased (the database keeps these columns empty).
- **Where they live**: a person added to someone's care gets that citizen's home address. "Lives with me" brings back someone who lives elsewhere (`set_dependent_home_to_mine()`).
- **Moving**: when a citizen's home changes, by any route, the people in their care who lived at the old home move to the new one the same day (trigger `move_dependents_with_guardian`, source `GUARDIAN_MOVED`); their history keeps the old home. Those living elsewhere stay put.
- **Removing**: removing someone from one's care stops them moving with the citizen; their address history stays.
- **Postal search**: postal staff can still find a person in care by name, shown as "Care of" their guardian.
- **Household groups**: named households with members, heads, custody and succession are no longer used. The tables `household_groups` and `household_members` and their data are kept, unused.

### Rejected Items Retention Policy

**Active Period (0-6 months)**:
- Full records in main tables
- Complete PII retained
- Users can resubmit or delete

**Archive Period (6-24 months)**:
- Moved to archive tables:
  - `rejected_requests_archive`
  - `rejected_citizen_addresses_archive`
  - `rejected_verifications_archive`
- PII preserved for appeals

**Anonymization (24+ months)**:
- PII removed from archives
- Statistical data retained
- Free-text notes and document paths removed too
- The `archive-old-rejected` job runs `archive_old_rejected()` on the 1st of each month at 3:00 UTC: it archives, anonymizes and writes a line in `cleanup_audit_log`

### Post Offices

Post offices are records that orders, staff and PO boxes refer to. **Location**: Work menu → Postal → Post offices.

- **Offices**: postal supervisors keep the list: code, name, town, province, street address, opening hours and phone. Closed offices stay on record but are not chosen for new mail. Citizens see the open offices, with their hours, under Deliveries in the citizen app.
- **Staff**: a supervisor places each postal staff member (clerk, agent, dispatcher, supervisor) at one office. Order lists and the PO boxes screen open on the person's own office; they can switch to another office or all of them. Office membership does not hide orders: it is a default and a filter.
- **Orders**: each order records the office that accepted it (the creator's office) and the office that delivers it. The delivering office is worked out by the database: the box's office for box mail; otherwise an open office in the recipient's town, or else in their province. The clerk can choose another office on the new-order form; dispatchers and supervisors can move an order until it goes to an agent. When an office is added or reopened, open orders in its area that had no office are given to it. The delivering office's code is printed on the label.
- **Agents**: a delivery agent placed at an office only receives orders that office delivers; the database refuses others. Agents not placed at any office, and orders with no office, are not restricted.
- **Hold at the post office**: in their delivery preferences a citizen who asks to have their mail held picks the office. Staff see that request on orders for that address (only the office, not the rest of the person's preferences).

### PO Boxes (Apartados)

Much mail in Equatorial Guinea goes to a PO box at a post office rather than to a door.

- **Post offices**: see above. Boxes belong to an office.
- **Boxes**: counter staff (postal clerk, dispatcher, supervisor) add boxes by number range and give a free box to a holder: a person or an organisation, recorded by name. When the holder's email belongs to a ConEG account, the box is linked to it and the holder sees the box's mail in the citizen app. A box is free, in use, suspended or closed, and has a paid-until date; payments themselves are not handled in the app.
- **Allowed collectors**: the holder (or the counter) can name up to 5 people who may collect the mail. They go when the box changes holder or is freed.
- **Mail to a box**: an order goes to an address or to a box, never both. Box mail is never given to a delivery agent. At the counter the clerk puts it in the box (status "Placed in PO box") or keeps it at the counter ("Waiting at the counter"). It always waits at the counter when the box is not in use, its rent has run out or there is cash on delivery to collect.
- **Hand-over**: the clerk checks ID, records who collected it and the last 4 digits of their ID, and the order becomes delivered with a "Collected at the counter" proof.

### Counter Payments: Tariffs and Receipts

Postage and PO box rent are paid at the counter. **Location**: Work menu → Postal → Payments.

- **Prices**: postal supervisors keep one national price list, in CFA francs: postage per package type and weight band (each band covers weights up to its limit; one band per type can have no limit), and the yearly PO box rent. A package with no weight recorded pays the lightest band. Anyone signed in can read the prices.
- **Postage**: the new-order form has a weight field and shows the postage. Once the order is created, the clerk records the payment: cash, mobile money (with its reference) or free, with a reason (for example government mail). The database works out the price itself; the app never sends an amount. An order's postage is taken once. Orders still to pay show "Postage unpaid" to counter staff, and can be paid later from the order's details.
- **Box rent**: once a yearly rent is set, renewing a box means taking the rent: the box is paid a year past its current paid-until date, or a year from today if it had run out. The paid-until date can then no longer be moved forward by hand. Before a rent is set, dates are entered by hand as before.
- **Receipts**: every payment gets a receipt number in sequence for its office and year (for example MAL-2026-000123), and can be printed. Postage is receipted at the office that accepted the order (or the clerk's own office). Payments are only written by the database's payment functions; counter staff can read them, delivery agents and citizens cannot.
- **Takings**: for an office and a day, every receipt with the totals in cash and mobile money and the number of free ones.
- **Voiding**: a supervisor can void a receipt, with a reason. It stays on record marked void and is no longer counted; the order's postage can be taken again, and voided box rent puts back the box's previous paid-until date (unless the date changed since).

### Mail from Abroad and Customs

Incoming international mail is received at the post office and, when needed, held for customs. **Location**: Work menu → Postal → From abroad (counter staff: clerks, dispatchers, supervisors, admins).

- **Receiving**: the clerk enters the item's international tracking number (UPU S10 format, 13 characters such as RR123456785FR; the check digit is verified, so a mistyped number is refused), the country of origin, the recipient (an address or a PO box), and the contents and declared value from the customs declaration (CN22/CN23). The item becomes an ordinary delivery order accepted at the clerk's office. The same item cannot be received twice.
- **Customs hold**: an item received with "Hold for customs" gets the status *Held at customs* and cannot be moved on by hand. Items not held go straight into the normal flow (delivery or PO box).
- **Customs decisions**: customs officers keep working on paper; postal staff record their decision: *released* (no duty: the order goes back to pending intake), *duty to pay* (with the amount in FCFA, which can be corrected), or *seized* (with a reason: the order is cancelled). The customs reference can be recorded.
- **Duty**: paid at the counter like postage, in cash or by mobile money, with a receipt numbered for the office holding the item. Duty cannot be waived. Paying releases the item. Voiding a duty receipt (supervisors) puts the item back at customs if it has not moved on since.
- **Overdue items**: items held for more than 30 days are marked overdue. A supervisor can return a held item to sender, with a reason. Nothing is returned automatically.
- **Postage**: mail from abroad has no postage to pay here; it was paid where it was posted.
- **Recipients**: citizens see where an item comes from and its customs state in My deliveries, including the duty and the office to pay at. The public tracking page also finds an item by its international tracking number; the duty amount and office are shown only after the recipient's phone check.

### Text Messages When Mail Arrives

Recipients get a text message (SMS) at the moments that matter to them. Messages are queued by the database and sent by the `send-sms` edge function, which the database scheduler (pg_cron with pg_net) calls every minute.

- **When**: mail ready to collect (put in a PO box, or waiting at the counter); an item from abroad held at customs, with a customs duty to pay (with the amount and office), or cleared by customs; out for delivery; delivered. At most one message per order and moment: never repeated.
- **To whom**: the phone on the order; for PO box mail without one, the box holder's phone. National numbers get +240.
- **Language**: that of the recipient's ConEG account (the box holder, or a citizen with a home at the address) when there is one; otherwise Spanish. Spanish messages avoid á, í, ó and ú so each fits one standard SMS (160 characters).
- **Switching off**: citizens in their delivery preferences (per address); box holders on their PO box (counter staff can also do it for them). Messages not sent are still recorded, with the reason.
- **History**: an order's details show postal staff each message, its text and status (waiting, sent, failed, not sent) and the reason one was not sent. Citizens cannot read this list.
- **Sending**: through Twilio. Set the secrets `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and either `TWILIO_MESSAGING_SERVICE_SID` or `TWILIO_FROM` (a number or sender name). Until then, messages are recorded as "SMS not set up". A failed send is retried up to three times; a number Twilio refuses is not retried; messages older than two days are not sent. Queuing a message never blocks the postal work that triggered it.

### Looking Up an Address by SMS

Anyone can text an address code, full (`GQ-BN-MAL-001A00-AB`) or short (`MAL 4821 7`), to the ConEG number and get the address back, with no app or data connection.

- **Reply**: what an exact code search in the app shows: the short code, street and building or landmark, neighbourhood, town and region, and a Google Maps link to the exact position. Only approved addresses are found, private ones included (the code is what people share to be found). Replies use plain letters (no accents) and fit two standard SMS.
- **What can be sent**: the code with or without dashes or spaces, in any case, alone or with words such as "Dirección", "adresse" or "where is"; the town's name may replace its three letters (`Malabo 4821 7`). A short code with a wrong check digit gets "a digit is wrong"; a text with no code gets a short explanation. "AYUDA", "AIDE" or "HELP" explains how it works.
- **Language**: French or English when the text has a word in that language (e.g. "adresse", "aide", "address", "where", "help"); otherwise Spanish.
- **Limits**: each phone may make 10 lookups an hour and 30 a day. Past that it gets one "try again later" an hour, then no reply. Help texts don't count.
- **Log**: every text is recorded (phone, text, outcome, address found) and kept 90 days; a daily job removes older ones. System admins see the last 7 days, with counts per outcome and a filter by phone, under Administration → System status → Address lookups by SMS. Nobody else can read it.
- **Setup**: in Twilio, set the number's "A message comes in" webhook to HTTP POST `https://<project>.supabase.co/functions/v1/sms-inbound`. The `sms-inbound` edge function checks each request's Twilio signature with the secret `TWILIO_AUTH_TOKEN` (the one used for sending) and refuses unsigned ones; without that secret it refuses everything. If Twilio calls another address (a proxy, a custom domain), set the secret `SMS_INBOUND_URL` to it. The replies are sent by Twilio as the answer to the incoming text; they don't go through the `send-sms` queue.

### Analytics and Reporting
- Address registration statistics
- Verification queue metrics
- Emergency response times
- Unit performance analytics
- Geographic coverage maps
- CAR adoption metrics
- People in care analytics
- Export to PDF/CSV

Every figure shown comes from recorded data; nothing is estimated or made up.

- **Registry (CAR) analytics**: CAR Administration → Analytics shows coverage, quality and privacy on one page. The registry administrator's Team page shows figures and quality under Figures.
- **Processing trends** (Quality dashboard): confirmed and pending registry addresses day by day over the last four weeks, from the daily snapshots in `car_quality_metrics`. A snapshot is saved each day the dashboard is opened, so the chart appears from the second day.
- **Police unit performance**: for each unit, the incidents it was assigned to and the share now resolved or closed. The ten busiest units are listed.
- **Verification tools**: "Auto-verify" checks the pin's precision and compares the address with the map (`analyze-coordinates`); if no map service is configured it says it could not check rather than guessing. "Approve coordinates" on the map records that the verifier checked the pin. The address photo is shown for the verifier to judge by eye; there is no automatic photo analysis.

---

## Administrator Guide

### System Configuration

#### Accounts
**Location**: Administration → Accounts (system administrator); Team → Accounts (registry administrator); Units & staff → Accounts (country-wide emergency supervisors and the centre manager). Each lead sees and gives only the roles of their area.

- **Create**: three steps (person, role, area). The `admin-user-operations` function creates the sign-in account, completes the profile, and sets the role and its area; if any part fails, the account is removed so it can be tried again. The password is shown once.
- **Roles that need an area**: field agent, verifier and registrar (region or town); emergency supervisors and the centre manager (whole country or one town); emergency and postal dispatchers and postal supervisors (one town).
- **Change**: open the person to change an area, take a role away, give another, correct their details, make a new password, or delete the account. Nobody can delete their own account or take away their own administrator role.
- **Several at once**: a CSV with name, email, phone, role, area and password (empty: one is made). It is checked before anything is created.
- **Same name**: names may repeat; each account has its own id and email. The list shows email and phone under every name, the confirmations include the email, and creating an account shows who already has that name (`accounts_with_name()`, migration `20270121120000`).
- **Everyone** (system administrator only): the filters Citizens and All users list every account page by page (`list_accounts()`).
- **Download list** (system administrator only): the chosen filter as an Excel workbook with the ConEG logo (`src/lib/excelList.ts`), with name, email, phone, roles, area and registration date; no identity documents, dates of birth or homes. `download_accounts()` asks for a reason and records each download in `account_downloads`, which nobody can change from the app.

#### System status
**Location**: Administration → System status. Read from `system_status()` (administrators only, reads only; migration `20270119120000`).

- **Automatic tasks**: each pg_cron job, when it last ran, and its failures in 24 hours. `send-sms` and `escalate-unanswered-backup` are late after 15 minutes, `forget-old-sms-lookups` after 26 hours.
- **Text messages**: failed, waiting more than 15 minutes, or not sent because SMS is not set up (last 7 days).
- **SMS address lookups**: phones over the limit or with 10 or more wrong codes in 7 days.
- **Archiving**: the last entry of `cleanup_audit_log`; late after 35 days.
- **Ownership documents**: shown only while some are left in public storage, with the button that moves them.
- **Downloads of the list of users**: the last 50, with who, when, which list, how many people and why.

### Monitoring and Maintenance

#### Daily Tasks
- Review pending verification queue
- Monitor emergency response metrics
- Check Administration → System status
- Review audit logs for anomalies
- Validate backup completion
- Check edge function error rates

#### Weekly Tasks
- Address quality review
- User activity analysis
- Performance metric reports
- Database optimization
- Security review

#### Monthly Tasks
- Comprehensive system audit
- User role review
- Geographic coverage analysis
- Partner API usage review
- Disaster recovery testing
- Retention policy execution review
- Archive cleanup verification

---

## User Guides by Role

### Field Agent Guide

#### Capturing New Addresses
1. **Prepare for field work**
   - Ensure mobile device charged
   - Enable GPS/location services
   - Download offline maps (if needed)
   - Check camera functionality

2. **At the location**
   - Open Dashboard → Capture Address
   - Wait for GPS lock (accuracy < 10m)
   - Take 3-5 photos (building, street, landmarks)
   - Fill in address details:
     - Street name, if the street has one
     - Neighbourhood (barrio), if known
     - Landmark or directions: required when the street has no name
       (e.g. "behind the Ela Nguema market, house with the blue gate")
     - Building number/name
     - Access notes
   - Review and submit

3. **Photo guidelines**
   - Front of building
   - Street view showing location
   - Nearest intersection or landmark
   - Any identifying features
   - Clear, well-lit images

4. **Quality standards**
   - GPS accuracy < 10 meters
   - Minimum 3 photos
   - Complete address description
   - Clear access instructions
   - No duplicate submissions

**Note**: Field agents submit to address_requests table. Submissions require verification before becoming official NAR addresses.

### Verifier Guide

#### Address Verification Process
1. **Access verification queue**
   - Login to Dashboard
   - Open Address requests: one list, the oldest first
   - Each request has three steps: the place, the proof, the decision
   - Note: Only addresses within your geographic scope appear

2. **Review address details**
   - Examine GPS coordinates
   - Review photos for quality
   - Check address completeness
   - Verify no duplicates nearby: the system lists addresses within 20 m, or
     within 50 m on the same street. A neighbouring house gets its own code;
     a home in a registered building is approved with "It is in this
     building", its floor and door, and no new code
   - Validate field agent notes

3. **Make decision**
   - **Approve**: If all quality criteria met
     - Calls approve_address_request()
     - Sets verified=true
     - Auto-publishes based on address type
     - Generates UAC automatically
   - **Correct and approve**, **ask for a field visit**, or **refuse** with a
     reason the applicant reads
   - **Reject**: If fundamental issues
     - Provide detailed reason
     - Document decision
     - Submitter can resubmit after corrections

4. **Quality criteria**
   - GPS accuracy verified
   - Photos clear and relevant
   - Not the same address twice (a close neighbour is not a duplicate)
   - Address description complete
   - Meets naming standards

#### Homes in buildings
1. Open the "Homes in buildings" tab
2. See who declares living there and whether someone else is or was registered
3. If in doubt, ask for a field visit or a document (rental contract, water bill)
4. Approve or refuse. Approving also confirms the resident who was waiting

#### CAR Verification (if verification_domain includes 'car')
1. Access Residency Verification queue
2. Review citizen declarations
3. Check supporting documentation
4. Verify against NAR records
5. Approve or reject with reason

### Citizen Guide

#### Declaring Your Address
1. **Access citizen portal**
   - Navigate to Citizen Portal
   - Login or create account
   - Verify email address

2. **Search for your address**
   - Use address search
   - Browse map to find location
   - Enter UAC if known
   - Select verified NAR address

3. **Declare residence**
   - Click "Declare This Address"
   - Choose type: Primary or Secondary
   - Say whether it is the whole house or one home in a building
   - For a home in a building, give the floor and door
   - Set privacy level
   - Add personal notes (optional)
   - Submit declaration

4. **Track verification**
   - If UAC verified in NAR → auto-approved instantly, unless a home in a
     building needs a check
   - Otherwise, view status in dashboard
   - Receive email notifications
   - Respond to verification requests

#### Registering a Business
1. Access Unified Address Request
2. Select "Register Business"
3. Search for or create address
4. Fill business details:
   - Organization name
   - Category
   - Contact information
   - Operating hours
5. Submit for approval
6. Track status in My Businesses

### Police Dispatcher Guide

#### Handling Emergency Calls
1. **Receive incident report**
   - Emergency call or system alert
   - Capture caller information
   - Record incident details
   - Verify location (UAC or description)

2. **Create incident**
   - Classify incident type
   - Assign priority level
   - Link to verified address
   - Add incident notes

3. **Dispatch units**
   - View available units
   - Select optimal unit(s)
   - Assign incident (status auto-updates to 'dispatched')
   - Provide briefing
   - Monitor response

4. **Coordinate response**
   - Track unit status
   - Facilitate communication
   - Send approved backup
   - Update incident progress
   - Close incident when resolved

---

## Technical Documentation

### Technology Stack

#### Frontend
- **Framework**: React 18.3+ with TypeScript
- **Build Tool**: Vite
- **UI Library**: Radix UI + shadcn/ui components
- **Styling**: Tailwind CSS
- **State Management**: TanStack Query
- **Routing**: React Router v6
- **Maps**: Google Maps, OpenStreetMap/Leaflet (fallback)
- **i18n**: i18next, react-i18next
- **Forms**: React Hook Form + Zod validation

#### Backend
- **Platform**: Supabase (PostgreSQL 15+)
- **Authentication**: Supabase Auth (JWT-based)
- **Database**: PostgreSQL with PostGIS extension
- **Storage**: Supabase Storage (S3-compatible)
- **Edge Functions**: Deno runtime (52+ functions)
- **Real-time**: WebSocket subscriptions

#### Mobile
- **Framework**: Capacitor 7
- **Platforms**: iOS, Android
- **Native Features**: Camera, Geolocation, QR Scanner

### Database Schema

#### Core Tables
```sql
-- User management
profiles (id, user_id, full_name, email, phone, national_id, created_at)
user_roles (id, user_id, role, created_at)
user_role_metadata (id, user_role_id, scope_type, scope_value)
person (id, auth_user_id, national_id, created_at)

-- NAR module
addresses (id, uac, latitude, longitude, street, neighbourhood, landmark,
           city, region, country,  -- a street or a landmark is required
           verified, public, address_type, business_address_type, photo_url,
           completeness_score, iso_compliance_score, created_at)
address_requests (id, requester_id, latitude, longitude, status, 
                  auto_verification_score, verification_analysis, 
                  reviewed_by, rejected_by, created_at)
organization_addresses (id, address_id, organization_name, business_category,
                        business_address_type, primary_contact_name,
                        operating_hours, created_by)

-- CAR module  
citizen_address (id, person_id, uac, unit_uac, address_kind, scope, status,
                 privacy_level, searchable_by_public, effective_from, 
                 effective_to, household_group_id)
citizen_address_event (id, person_id, citizen_address_id, event_type, 
                       actor_id, payload, at)
household_groups, household_members  -- no longer used; data kept
household_dependents (id, guardian_person_id, full_name, date_of_birth,
                      dependent_type, relationship_to_guardian)
residency_ownership_verifications (id, user_id, uac, verification_type,
                                   status, verifier_notes)

-- Emergency module
emergency_incidents (id, incident_number, incident_uac, emergency_type, 
                     status, priority_level, assigned_units[], 
                     encrypted_message, dispatched_at, resolved_at)
emergency_units (id, unit_name, unit_code, unit_type, status,
                 location_latitude, location_longitude, coverage_region)
emergency_unit_members (id, unit_id, officer_id, role, is_lead)
emergency_notifications (id, user_id, incident_id, title, message, 
                         priority_level, read)

-- Archive tables
rejected_requests_archive (id, original_id, requester_id, archived_at,
                           anonymized_at, retention_metadata)
rejected_citizen_addresses_archive (id, original_id, person_id, archived_at,
                                    anonymized_at, retention_metadata)
rejected_verifications_archive (id, original_id, user_id, archived_at,
                                anonymized_at, retention_metadata)
```

#### Security Functions
```sql
-- Role checking
has_role(_user_id UUID, _role app_role) → BOOLEAN
get_user_role(_user_id UUID) → app_role
has_role_with_scope(_user_id UUID, _role app_role, _scope_type TEXT, 
                    _scope_value TEXT) → BOOLEAN

-- Address operations
generate_unified_uac_unique(country, region, city, address_id) → TEXT
approve_address_request(request_id, approved_by) → UUID
approve_business_address_request(request_id, approved_by) → JSONB
check_address_duplicates(lat, lng, street, city, region, country) → JSONB
flag_address_for_review(address_id, reason, analysis, recommendations) → BOOLEAN

-- CAR operations
add_secondary_address(person_id, scope, uac, unit_uac, source) → UUID
set_primary_address(person_id, scope, uac, unit_uac, effective_date) → UUID
set_citizen_address_status(address_id, status, actor_id) → VOID
trigger_auto_approve_citizen_address() → TRIGGER
log_auto_approval_event() → TRIGGER

-- Retention operations
archive_old_rejected_requests() → JSONB
archive_old_rejected_citizen_addresses() → JSONB
archive_old_rejected_verifications() → JSONB
anonymize_archived_records() → JSONB
archive_old_rejected() → JSONB   -- monthly job: runs the four above

-- Emergency operations
generate_incident_number() → TEXT
generate_incident_uac(country, region, city, incident_id) → TEXT
auto_update_incident_status() → TRIGGER
```

### Edge Functions (42+)

**Address Management**:
- `address-search-api` - Public search endpoint
- `address-validation-api` - Coordinate validation
- `auto-verify-address` - Rule check of address requests for the reviewer (staff only; never approves)
- `analyze-coordinates` - GPS accuracy check
- `generate-missing-uacs` - Batch UAC generation
- `address-webhook-triggers` - Partner notifications
- `register-business-address` - Business registration
- `search-citizen-addresses` - CAR search

**Emergency Management**:
- `process-emergency-alert` - Alert processing
- `notify-incident-reporter` - Citizen updates
- `notify-unit-assignment` - Unit notifications
- `decrypt-incident-data` - Secure data access
- `police-incident-actions` - Incident operations
- `process-backup-request` - Backup coordination
- `unit-communications` - Inter-unit messaging

**Analytics & Reporting**:
- `unified-address-statistics` - Statistical reports
- `coverage-analytics-api` - Coverage metrics

**Administration**:
- `admin-user-operations` - User management
- `admin-address-requests` - Request handling
- `police-operator-management` - Police user ops
- `cleanup-rejected-items` - Retention enforcement

---

## Troubleshooting

### Common Issues

#### Address Not Appearing After Submission
**Symptoms**: Address captured but not visible in verification queue
**Causes**: 
- GPS accuracy insufficient
- Missing required fields
- Photo upload failed
- Geographic scope mismatch

**Solutions**:
1. Check GPS accuracy (should be < 10m)
2. Verify all required fields completed
3. Ensure minimum 3 photos uploaded
4. Check network connectivity
5. Verify submitter's geographic scope matches address location

#### Verification Queue Empty
**Symptoms**: Verifier sees no pending addresses
**Causes**:
- All addresses verified
- Geographic scope restriction
- Filter settings too restrictive

**Solutions**:
1. Check filter settings
2. Verify geographic scope assignment matches regions with pending requests
3. Confirm addresses exist in system
4. Check role permissions and verification domain

#### CAR Declaration Not Auto-Approving
**Symptoms**: Citizen address stays in SELF_DECLARED status
**Causes**:
- UAC not in verified NAR addresses
- NAR address not verified
- Trigger function not firing

**Solutions**:
1. Verify UAC exists in addresses table with verified=true
2. Check trigger_auto_approve_citizen_address() is enabled
3. Review citizen_address_event for AUTO_VERIFY events

#### Emergency Dispatch Not Receiving Incidents
**Symptoms**: Incidents created but dispatcher not notified
**Causes**:
- Notification system disabled
- Dispatcher offline
- Role assignment issue

**Solutions**:
1. Verify dispatcher online status
2. Check notification settings
3. Confirm dispatcher role assigned correctly
4. Review edge function logs for process-emergency-alert

#### Map Not Loading (Fallback Active)
**Symptoms**: OpenStreetMap shown instead of Google Maps
**Causes**:
- Google Maps billing not enabled
- API key invalid or missing
- Quota exceeded

**Solutions**:
1. System automatically falls back to OSM - no action needed
2. To restore Google Maps: verify billing and API keys
3. Check edge function logs for get-google-maps-token errors

#### Translation Keys Displayed
**Symptoms**: Users see "common.button.save" instead of translated text
**Causes**:
- Missing translation key in locale files
- Wrong namespace used
- Translation not loaded

**Solutions**:
1. Check translation files for missing keys
2. Add the missing text to the three language files in `src/locales`
3. Verify useTranslation hook has correct namespace

### Error Codes

| Code | Meaning | Action |
|------|---------|--------|
| AUTH_001 | Invalid credentials | Re-login |
| AUTH_002 | Session expired | Refresh session |
| ADDR_001 | Duplicate address | Review nearby addresses |
| ADDR_002 | Invalid GPS | Recapture coordinates |
| ADDR_003 | Incomplete business data | Provide organization_name and business_category |
| PHOTO_001 | Upload failed | Retry upload |
| CAR_001 | UAC not found | Verify UAC in NAR first |
| CAR_002 | Auto-approval failed | Submit for manual review |
| EMERG_001 | Unit unavailable | Select different unit |
| SYNC_001 | Conflict detected | Review and resolve |
| SCOPE_001 | Geographic access denied | Contact admin for scope update |

### Support Contacts

**Technical Support**: tech-support@biakam.gq
**Emergency Issues**: emergency-support@biakam.gq  
**System Administrator**: admin@biakam.gq

---

*Last Updated: March 2026*
*System Version: 4.1*
*Document Version: 4.0*
