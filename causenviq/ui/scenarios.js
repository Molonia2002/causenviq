const t=(min)=>'2026-12-21T09:'+String(min).padStart(2,'0')+':00+01:00';
const record=(id,title,detail,type,time)=>({id,title,detail,type,time,labels:[]});
export const scenarios=[
 {id:'campus',name:'Campus outage + security alerts',severity:'High',description:'A firewall change, OSPF adjacency failure and suspicious login attempts overlap.',records:[
 record('CVQ-101','Campus connectivity outage','Finance VLAN unreachable; OSPF adjacency failure on core uplink. Application access interrupted.','Incident',t(12)),
 record('CVQ-093','Approved firewall ACL change','Firewall ACL changed during maintenance; change ticket references the impacted campus segment.','Change',t(4)),
 record('CVQ-102','Suspicious admin authentication','Multiple failed logins against admin from unexpected location. All attempts blocked; no successful unauthorized login.','Security alert',t(14)),
 record('CVQ-103','Link health verification','Links are up; optics normal; no CRC errors on campus uplink.','Verification',t(20)),
 record('CVQ-061','Historical similar ACL regression','Previous ACL configuration change led to OSPF adjacency failure; compare approved diff.','Historical incident',null)]},
 {id:'identity',name:'Privileged identity incident',severity:'High',description:'Authentication anomalies and a separate approved test must be distinguished.',records:[
 record('CVQ-201','Privileged authentication anomaly','Repeated failed login to admin account from unusual source. Unexpected session observed; outcome not yet verified.','Incident',t(7)),
 record('CVQ-202','Identity monitoring alert','Failed authentication for privileged account from unknown device; investigate MFA logs.','Security alert',t(8)),
 record('CVQ-203','Network health review','Links are up and DNS resolution normal across monitored systems.','Verification',t(13)),
 record('CVQ-204','Approved security exercise','Approved identity test on a separate test account; do not merge with admin incident without evidence.','Change',t(2))]},
 {id:'dns',name:'DNS-dependent application failure',severity:'Medium',description:'A resolver maintenance event is followed by application connectivity problems.',records:[
 record('CVQ-301','Application access failure','Application unreachable from branch users; DNS resolver timeout and service unavailable.','Incident',t(16)),
 record('CVQ-302','Resolver maintenance','DNS resolver updated during approved maintenance. Verify upstream forwarding.','Change',t(5)),
 record('CVQ-303','Branch connectivity check','Links are up, optics normal; routing adjacency stable.','Verification',t(20)),
 record('CVQ-304','Application service check','Application timeout occurs when resolver timeout is observed.','Verification',t(21))]}
];
scenarios.unshift({id:'trace',name:'Campus outage · ACL investigation',severity:'Critical',description:'Finance VLAN 104 lost connectivity after a firewall change. A separate login alert needs review.',records:[
record('CVQ-101','Campus connectivity outage','OSPF adjacency failure in area 0. A multicast filtering issue is suspected. Check the effective policy before attributing the outage to this change.','Incident','2026-12-21T02:16:12Z'),
record('CR-4022','Firewall ACL change','Firewall ACL modified. Rule 14 references 10.42.0.0/16. The record alone cannot establish which packets were blocked.','Change','2026-12-21T02:14:05Z'),
record('NET-104','Finance VLAN isolated','Finance VLAN 104 unreachable. Verify routing and the scope of the outage.','Service impact','2026-12-21T02:18:00Z'),
record('AUTH-03','Admin login anomaly','Failed login attempts targeting a privileged account on the bastion. No confirmed compromise. Verify the identity and MFA outcome.','Security alert','2026-12-21T01:55:10Z'),
record('INC-8821','Prior ACL regression','March 2026. A previous ACL configuration change affected connectivity. Compare the two policies before drawing conclusions.','Historical incident',null),
record('PHY-01','Optical link healthy','Links are up and optics normal at verification. This weighs against a persistent physical failure. A transient interruption remains possible.','Verification','2026-12-21T02:22:15Z')
]});
